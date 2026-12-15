-- Moderation: member delete/purge, blocked words, anti-spam limits.
-- Writes stay behind SECURITY DEFINER functions; clients get no new table privileges beyond
-- what the policies below allow.

-- ───────────────────────── members.created_by ─────────────────────────
-- Who added a placeholder member. Clients cannot read it: the select grant from 0004 is a
-- column list, and this column is not on it. Existing rows stay NULL.
ALTER TABLE public.members ADD COLUMN created_by uuid DEFAULT auth.uid();
--> statement-breakpoint
-- ───────────────────────── blocked_words ─────────────────────────
CREATE TABLE public.blocked_words (
  workspace_id uuid NOT NULL REFERENCES public.workspaces (id),
  word text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, word),
  CONSTRAINT blocked_words_word_shape CHECK (char_length(word) BETWEEN 1 AND 40 AND word = btrim(word))
);
ALTER TABLE public.blocked_words ENABLE ROW LEVEL SECURITY;
-- Start from nothing; only the admin policies below open anything up.
REVOKE ALL ON public.blocked_words FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.blocked_words TO authenticated;
CREATE POLICY blocked_words_select ON public.blocked_words FOR SELECT TO authenticated
  USING (public.is_admin(workspace_id));
CREATE POLICY blocked_words_insert ON public.blocked_words FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(workspace_id));
CREATE POLICY blocked_words_delete ON public.blocked_words FOR DELETE TO authenticated
  USING (public.is_admin(workspace_id));
--> statement-breakpoint
-- ───────────────────────── text normalisation ─────────────────────────
-- Two views of a text, because Vietnamese tone marks cut both ways:
--   keep_accents = false: diacritics stripped. Plain entries ("dit", "dm") match "địt", "ĐM".
--   keep_accents = true:  diacritics kept. Entries that have them ("lồn", "đéo") only match
--                         the same accented spelling, so "lớn", "buổi", "các" (big, session,
--                         the) are not caught just because "lon", "buoi", "cac" are slurs.
-- glue = true also drops . _ * - so "d.m" and "f_u_c_k" read as "dm" and "fuck".
-- Everything else that is not a letter or digit becomes a single space; runs of single
-- letters ("d m", "f u c k") are joined; 0 1 3 4 @ $ become o i e a a s.
CREATE FUNCTION public.moderation_norm(txt text, keep_accents boolean, glue boolean) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $fn$
DECLARE
  v_up constant text := 'ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ';
  v_low constant text := 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ';
  v_plain constant text := repeat('a', 17) || repeat('e', 11) || repeat('i', 5)
    || repeat('o', 17) || repeat('u', 11) || repeat('y', 5) || 'd';
  t text := lower(translate(normalize(coalesce(txt, ''), NFC), v_up, v_low));
BEGIN
  t := translate(t, '0134@$', 'oieaas');
  IF glue THEN
    t := regexp_replace(t, '[._*-]+', '', 'g');
  END IF;
  IF keep_accents THEN
    t := regexp_replace(t, '[^a-z0-9' || v_low || ']+', ' ', 'g');
  ELSE
    t := regexp_replace(translate(t, v_low, v_plain), '[^a-z0-9]+', ' ', 'g');
  END IF;
  t := btrim(regexp_replace(t, ' +', ' ', 'g'));
  -- The space after a single letter that is followed by another single letter.
  RETURN regexp_replace(t, '(?<![^ ])([a-z]) (?=[a-z]( |$))', '\1', 'g');
END
$fn$;
--> statement-breakpoint
-- Entries match whole words only, however short; an entry of 5+ characters also matches inside
-- a word ("fucking", "motherfucker"). Each letter may repeat ("fuuuck", "ccc"), but a text is
-- never collapsed, so "cc" does not match "access" and "ass" does not match "class".
-- Not callable by clients: they could use it to read the list one word at a time.
CREATE FUNCTION public.contains_blocked_word(ws uuid, txt text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE
  r1 text := public.moderation_norm(txt, true, false);
  r2 text := public.moderation_norm(txt, true, true);
  s1 text := public.moderation_norm(txt, false, false);
  s2 text := public.moderation_norm(txt, false, true);
  w record;
  e_a text;
  e_s text;
  v_accented boolean;
  v_entry text;
  v_pat text;
BEGIN
  IF btrim(coalesce(txt, '')) = '' THEN
    RETURN false;
  END IF;
  FOR w IN SELECT word FROM public.blocked_words WHERE workspace_id = ws LOOP
    e_a := public.moderation_norm(w.word, true, false);
    e_s := public.moderation_norm(w.word, false, false);
    CONTINUE WHEN e_a = '' OR e_s = '';
    v_accented := e_a <> e_s;
    v_entry := CASE WHEN v_accented THEN e_a ELSE e_s END;
    v_pat := regexp_replace(v_entry, '(.)', '\1+', 'g');
    IF char_length(replace(v_entry, ' ', '')) < 5 THEN
      v_pat := '(^| )' || v_pat || '( |$)';
    END IF;
    IF (v_accented AND (r1 ~ v_pat OR r2 ~ v_pat)) OR (NOT v_accented AND (s1 ~ v_pat OR s2 ~ v_pat)) THEN
      RETURN true;
    END IF;
  END LOOP;
  RETURN false;
END
$fn$;
--> statement-breakpoint
-- ───────────────────────── starter list ─────────────────────────
-- Entries without tone marks are matched with diacritics stripped, so they must not be common
-- words once stripped: no "lon", "cac", "buoi", "deo", "du", "ngu" (lớn, các, buổi, dẻo, dụ, ngủ).
-- Their accented spellings are listed instead and only match as written.
CREATE FUNCTION public.starter_blocked_words() RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT ARRAY[
    -- English
    'fuck', 'fucking', 'fucker', 'fucked', 'motherfucker', 'stfu',
    'shit', 'shitty', 'shithead', 'bullshit',
    'bitch', 'bastard', 'asshole', 'dumbass', 'jackass', 'ass',
    'cunt', 'cunts', 'twat', 'wank', 'slut', 'sluts', 'slutty', 'whore',
    'pussy', 'dildo', 'blowjob', 'handjob', 'jizz', 'boobs', 'tits',
    'porn', 'porno', 'sex', 'sexy', 'milf', 'hentai', 'orgasm',
    'nigga', 'nigger', 'fag', 'faggot', 'tranny', 'retarded',
    'rape', 'rapist', 'kys', 'kill yourself',
    -- Vietnamese, plain spellings and teen code
    'dm', 'dmm', 'dcm', 'dcmm', 'dkm', 'clm', 'cmm', 'cmn', 'vl', 'vcl', 'vkl', 'cc', 'loz',
    'dit', 'djt', 'dit me', 'dit con me', 'djt me',
    'khon nan', 'suc vat', 'oc cho', 'thang cho', 'mat day',
    -- Vietnamese, accented spellings (matched as written)
    'lồn', 'vãi lồn', 'buồi', 'cặc', 'con cặc', 'đéo', 'đếch', 'địt', 'địt mẹ', 'đụ', 'đụ má',
    'đĩ', 'con đĩ', 'cứt', 'chó chết', 'đồ chó', 'thằng chó', 'đmm', 'đcm'
  ]
$$;
--> statement-breakpoint
INSERT INTO public.blocked_words (workspace_id, word)
  SELECT w.id, s FROM public.workspaces w CROSS JOIN unnest(public.starter_blocked_words()) s
  ON CONFLICT DO NOTHING;
--> statement-breakpoint
CREATE FUNCTION public.seed_blocked_words() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.blocked_words (workspace_id, word)
    SELECT NEW.id, s FROM unnest(public.starter_blocked_words()) s
    ON CONFLICT DO NOTHING;
  RETURN NEW;
END
$$;
CREATE TRIGGER workspaces_seed_blocked_words AFTER INSERT ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.seed_blocked_words();
--> statement-breakpoint
-- ───────────────────────── members: blocked names and placeholder spam ─────────────────────────
-- SECURITY DEFINER so it can read blocked_words for the caller. Inside it current_user is the
-- owner, but the `role` setting is still the caller's: only anon/authenticated sessions are
-- limited (this includes join_workspace and create_workspace, which run in the caller's
-- session). Server roles and direct SQL are not. Admins are trusted.
CREATE FUNCTION public.moderate_member_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_day timestamptz := date_trunc('day', now() AT TIME ZONE 'utc') AT TIME ZONE 'utc';
BEGIN
  IF current_setting('role') NOT IN ('anon', 'authenticated') OR public.is_admin(NEW.workspace_id) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.display_name IS NOT DISTINCT FROM OLD.display_name THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' AND NEW.user_id IS NULL THEN
    -- A client cannot claim someone else added the row.
    NEW.created_by := auth.uid();
    -- Two inserts at once must not both pass.
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.created_by::text, 2));
    IF (SELECT count(*) FROM public.members
      WHERE created_by = NEW.created_by AND user_id IS NULL AND created_at >= v_day) >= 5
    THEN
      RAISE EXCEPTION 'MEMBER_LIMIT';
    END IF;
  END IF;
  IF public.contains_blocked_word(NEW.workspace_id, NEW.display_name) THEN
    RAISE EXCEPTION 'BLOCKED_WORDS';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER members_moderate BEFORE INSERT OR UPDATE ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.moderate_member_write();
--> statement-breakpoint
-- ───────────────────────── create_kudos: blocked words, burst, duplicates ─────────────────────────
-- Same signature and checks as 0007, plus BLOCKED_WORDS on the note, then SLOW_DOWN and
-- DUPLICATE_KUDOS after the daily limits. admin_create_kudos / admin_update_kudos are not filtered.
CREATE OR REPLACE FUNCTION public.create_kudos(
  p_workspace uuid, p_to uuid, p_kind public.kind, p_note text, p_flower jsonb
) RETURNS public.kudos
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_from uuid;
  v_banned timestamptz;
  v_rules jsonb;
  v_day timestamptz := date_trunc('day', now() AT TIME ZONE 'utc') AT TIME ZONE 'utc';
  v_week timestamptz := date_trunc('week', now() AT TIME ZONE 'utc') AT TIME ZONE 'utc';
  v_note text := public.moderation_norm(p_note, false, false);
  v_row public.kudos;
BEGIN
  -- Serialises creation per workspace; every statement below then sees committed kudos
  -- (each takes a new snapshot under READ COMMITTED).
  PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace::text, 0));

  -- FOR SHARE: neither member can be soft-deleted before the insert commits.
  SELECT id, banned_at INTO v_from, v_banned FROM public.members
    WHERE workspace_id = p_workspace AND user_id = auth.uid() AND deleted_at IS NULL
    FOR SHARE;
  IF v_from IS NULL THEN
    RAISE EXCEPTION 'NOT_MEMBER';
  END IF;
  IF v_banned IS NOT NULL THEN
    RAISE EXCEPTION 'BANNED';
  END IF;

  PERFORM 1 FROM public.members
    WHERE id = p_to AND workspace_id = p_workspace AND deleted_at IS NULL
    FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'BAD_TARGET';
  END IF;
  IF p_to = v_from THEN
    RAISE EXCEPTION 'SELF_KUDOS';
  END IF;
  IF char_length(p_note) > 80 THEN
    RAISE EXCEPTION 'NOTE_TOO_LONG';
  END IF;
  IF public.contains_blocked_word(p_workspace, p_note) THEN
    RAISE EXCEPTION 'BLOCKED_WORDS';
  END IF;

  SELECT rules INTO v_rules FROM public.workspaces WHERE id = p_workspace;

  IF (SELECT count(*) FROM public.kudos
    WHERE from_member = v_from AND deleted_at IS NULL AND created_at >= v_day)
    >= COALESCE((v_rules ->> 'maxGivePerDay')::int, 10)
  THEN
    RAISE EXCEPTION 'GIVE_LIMIT';
  END IF;
  IF (SELECT count(*) FROM public.kudos
    WHERE to_member = p_to AND deleted_at IS NULL AND created_at >= v_day)
    >= COALESCE((v_rules ->> 'maxReceivePerDay')::int, 5)
  THEN
    RAISE EXCEPTION 'RECEIVE_LIMIT';
  END IF;
  IF p_kind = 'shout' AND (SELECT count(*) FROM public.kudos
    WHERE from_member = v_from AND kind = 'shout' AND deleted_at IS NULL AND created_at >= v_week)
    >= COALESCE((v_rules ->> 'shoutsPerWeek')::int, 2)
  THEN
    RAISE EXCEPTION 'SHOUT_LIMIT';
  END IF;

  -- Burst: soft-deleted kudos count too, so deleting them does not reset it.
  IF (SELECT count(*) FROM public.kudos
    WHERE from_member = v_from AND created_at > now() - interval '60 seconds') >= 3
  THEN
    RAISE EXCEPTION 'SLOW_DOWN';
  END IF;
  -- Same note to the same person within a day. A kudos with no note is never a duplicate.
  IF v_note <> '' AND EXISTS (SELECT 1 FROM public.kudos
    WHERE from_member = v_from AND to_member = p_to AND deleted_at IS NULL
      AND created_at > now() - interval '24 hours'
      AND public.moderation_norm(note, false, false) = v_note)
  THEN
    RAISE EXCEPTION 'DUPLICATE_KUDOS';
  END IF;

  INSERT INTO public.kudos (workspace_id, to_member, from_member, kind, note, flower)
    VALUES (p_workspace, p_to, v_from, p_kind, p_note, p_flower)
    RETURNING * INTO v_row;
  RETURN v_row;
END
$$;
--> statement-breakpoint
-- ───────────────────────── join_workspace: blocked display names ─────────────────────────
CREATE OR REPLACE FUNCTION public.join_workspace(p_code text, p_display_name text) RETURNS public.workspaces
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_display text := btrim(p_display_name);
  v_ws public.workspaces;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;
  SELECT * INTO v_ws FROM public.workspaces WHERE invite_code = p_code;
  IF v_ws.id IS NULL THEN
    RAISE EXCEPTION 'INVALID_INVITE';
  END IF;
  IF EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = v_ws.id AND user_id = auth.uid() AND deleted_at IS NULL)
  THEN
    RETURN v_ws;
  END IF;
  IF EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = v_ws.id AND user_id = auth.uid() AND banned_at IS NOT NULL)
  THEN
    RAISE EXCEPTION 'BANNED';
  END IF;
  IF COALESCE(char_length(v_display) NOT BETWEEN 1 AND 40, true) THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;
  IF public.contains_blocked_word(v_ws.id, v_display) THEN
    RAISE EXCEPTION 'BLOCKED_WORDS';
  END IF;

  INSERT INTO public.members (workspace_id, user_id, display_name, island_id, palette)
    VALUES (v_ws.id, auth.uid(), v_display,
      (SELECT id FROM public.islands WHERE workspace_id = v_ws.id AND deleted_at IS NULL
        ORDER BY created_at, id LIMIT 1),
      '["#f2c14e","#d9623b","#4f6a33"]')
    ON CONFLICT (workspace_id, user_id) WHERE user_id IS NOT NULL AND deleted_at IS NULL DO NOTHING;
  RETURN v_ws;
END
$$;
--> statement-breakpoint
-- ───────────────────────── admin: delete, restore and purge members ─────────────────────────
-- Soft delete (p_deleted) or restore. Like admin_merge_members it sets members.deleted_at and
-- leaves every kudos where it is; the garden and the pickers already skip deleted members.
-- assert_member_admin_change gives LAST_OWNER, and FORBIDDEN for a non-owner removing an owner
-- or admin; SELF_DELETE stops anyone removing their own row.
CREATE FUNCTION public.admin_set_member_deleted(p_id uuid, p_deleted boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_old public.members;
  v_new public.members;
BEGIN
  IF p_deleted IS NULL THEN
    RAISE EXCEPTION 'BAD_INPUT';
  END IF;
  SELECT * INTO v_old FROM public.members WHERE id = p_id FOR UPDATE;
  -- Also covers a missing row: is_admin(NULL) is false.
  IF NOT public.is_admin(v_old.workspace_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF p_deleted AND v_old.user_id = auth.uid() AND v_old.role <> 'owner' THEN
    RAISE EXCEPTION 'SELF_DELETE';
  END IF;
  v_new := v_old;
  v_new.deleted_at := CASE WHEN p_deleted THEN COALESCE(v_old.deleted_at, now()) ELSE NULL END;
  -- A person who joined again after being removed already has an active row.
  IF NOT p_deleted AND v_old.user_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.members m
    WHERE m.workspace_id = v_old.workspace_id AND m.user_id = v_old.user_id
      AND m.deleted_at IS NULL AND m.id <> v_old.id)
  THEN
    RAISE EXCEPTION 'ALREADY_ACTIVE';
  END IF;

  PERFORM public.assert_member_admin_change(v_old, v_new);
  IF p_deleted AND v_old.user_id = auth.uid() THEN
    RAISE EXCEPTION 'SELF_DELETE';
  END IF;

  UPDATE public.members SET deleted_at = v_new.deleted_at WHERE id = p_id;
END
$$;
--> statement-breakpoint
-- Permanent. Only a soft-deleted member that is not an owner and has no kudos at all (given or
-- received, soft-deleted ones included). Only an owner removes an admin.
CREATE FUNCTION public.admin_purge_member(p_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_old public.members;
BEGIN
  SELECT * INTO v_old FROM public.members WHERE id = p_id FOR UPDATE;
  IF NOT public.is_admin(v_old.workspace_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_old.deleted_at IS NULL THEN
    RAISE EXCEPTION 'MEMBER_NOT_DELETED';
  END IF;
  IF v_old.role = 'owner' THEN
    RAISE EXCEPTION 'MEMBER_IS_OWNER';
  END IF;
  IF v_old.role = 'admin' AND NOT public.is_owner(v_old.workspace_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  -- create_kudos holds FOR SHARE on its members until it commits, and ignores deleted ones.
  IF EXISTS (SELECT 1 FROM public.kudos k WHERE k.from_member = p_id OR k.to_member = p_id) THEN
    RAISE EXCEPTION 'MEMBER_HAS_KUDOS';
  END IF;
  DELETE FROM public.seen_marks WHERE member_id = p_id;
  DELETE FROM public.members WHERE id = p_id;
END
$$;
--> statement-breakpoint
-- ───────────────────────── privileges ─────────────────────────
-- Trigger functions need no EXECUTE for the table's users. The text helpers and
-- contains_blocked_word are internal: clients must not be able to probe the list.
REVOKE EXECUTE ON FUNCTION
  public.moderation_norm(text, boolean, boolean),
  public.contains_blocked_word(uuid, text),
  public.starter_blocked_words(),
  public.seed_blocked_words(),
  public.moderate_member_write(),
  public.admin_set_member_deleted(uuid, boolean),
  public.admin_purge_member(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.admin_set_member_deleted(uuid, boolean),
  public.admin_purge_member(uuid)
  TO authenticated;
