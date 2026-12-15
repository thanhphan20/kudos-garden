CREATE TABLE "banners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"message" text NOT NULL,
	"tone" text DEFAULT 'info' NOT NULL,
	"link_url" text,
	"active" boolean DEFAULT false NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "banned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
-- ───────────────────────── banners ─────────────────────────
ALTER TABLE public.banners ADD CONSTRAINT banners_message_length
  CHECK (char_length(message) BETWEEN 1 AND 200 AND btrim(message) <> '');
ALTER TABLE public.banners ADD CONSTRAINT banners_tone CHECK (tone IN ('info', 'success', 'warning'));
-- The link is rendered as an <a href>: http(s) only, so no javascript: or data: URLs.
ALTER TABLE public.banners ADD CONSTRAINT banners_link_url
  CHECK (link_url IS NULL OR (char_length(link_url) <= 500 AND link_url ~* '^https?://[^[:space:]]+$'));
ALTER TABLE public.banners ADD CONSTRAINT banners_window
  CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at);
CREATE INDEX banners_workspace_active ON public.banners (workspace_id) WHERE active;
--> statement-breakpoint
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
-- Only the policies below decide who may do what: start from nothing.
REVOKE ALL ON public.banners FROM anon, authenticated;
GRANT SELECT ON public.banners TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.banners TO authenticated;
--> statement-breakpoint
-- Policies are OR-ed. anon cannot execute is_member(), so the public one must not call it.
CREATE POLICY banners_select_public ON public.banners FOR SELECT TO anon, authenticated
  USING (
    active
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at > now())
    AND EXISTS (SELECT 1 FROM public.workspaces w WHERE w.id = workspace_id AND w.is_public)
  );
CREATE POLICY banners_select_member ON public.banners FOR SELECT TO authenticated
  USING (
    active
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at > now())
    AND public.is_member(workspace_id)
  );
CREATE POLICY banners_admin_all ON public.banners FOR ALL TO authenticated
  USING (public.is_admin(workspace_id)) WITH CHECK (public.is_admin(workspace_id));
--> statement-breakpoint
CREATE FUNCTION public.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;
CREATE TRIGGER banners_touch BEFORE UPDATE ON public.banners
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
--> statement-breakpoint
-- ───────────────────────── bans, and rules for changing members ─────────────────────────
-- A banned admin has no admin powers. Banned members stay members (they can still look).
CREATE OR REPLACE FUNCTION public.is_admin(ws uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = ws AND user_id = auth.uid() AND deleted_at IS NULL AND banned_at IS NULL
      AND role IN ('owner', 'admin'))
$$;
CREATE OR REPLACE FUNCTION public.is_owner(ws uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = ws AND user_id = auth.uid() AND deleted_at IS NULL AND banned_at IS NULL
      AND role = 'owner')
$$;
--> statement-breakpoint
-- What an admin may do to a member row, shared by the guard trigger (direct client updates)
-- and admin_set_member / admin_merge_members. SECURITY DEFINER functions run as the table
-- owner, where the guard trigger does not apply, so they must call this themselves.
CREATE FUNCTION public.assert_member_admin_change(o public.members, n public.members) RETURNS void
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  -- Only an owner edits another owner's row.
  IF o.role = 'owner' AND o.user_id IS DISTINCT FROM auth.uid() AND NOT public.is_owner(o.workspace_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  -- Only an owner grants or removes owner/admin, or bans / removes an owner or admin.
  IF (o.role <> 'member' OR n.role <> 'member')
    AND (n.role <> o.role OR n.deleted_at IS DISTINCT FROM o.deleted_at OR n.banned_at IS DISTINCT FROM o.banned_at)
    AND NOT public.is_owner(o.workspace_id)
  THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  -- Owners are never banned: demote first.
  IF n.banned_at IS NOT NULL AND n.banned_at IS DISTINCT FROM o.banned_at AND n.role = 'owner' THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  -- The workspace keeps at least one owner who can sign in.
  IF o.role = 'owner' AND o.deleted_at IS NULL AND (n.role <> 'owner' OR n.deleted_at IS NOT NULL) THEN
    -- Two owners demoting each other at once must not both pass.
    PERFORM pg_advisory_xact_lock(hashtextextended(o.workspace_id::text, 1));
    IF NOT EXISTS (SELECT 1 FROM public.members m
      WHERE m.workspace_id = o.workspace_id AND m.id <> o.id AND m.role = 'owner'
        AND m.user_id IS NOT NULL AND m.deleted_at IS NULL AND m.banned_at IS NULL)
    THEN
      RAISE EXCEPTION 'LAST_OWNER';
    END IF;
  END IF;
END
$$;
--> statement-breakpoint
-- banned_at is not in the column grant, and a non-admin cannot change it: the jsonb diff below
-- covers every column except display_name, palette and hidden.
CREATE OR REPLACE FUNCTION public.guard_member_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id
    OR NEW.workspace_id <> OLD.workspace_id
    OR NEW.user_id IS DISTINCT FROM OLD.user_id
    OR NOT EXISTS (SELECT 1 FROM public.islands i
      WHERE i.id = NEW.island_id AND i.workspace_id = NEW.workspace_id)
  THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF NOT public.is_admin(OLD.workspace_id) THEN
    IF to_jsonb(NEW) - ARRAY['display_name', 'palette', 'hidden']
      <> to_jsonb(OLD) - ARRAY['display_name', 'palette', 'hidden']
    THEN
      RAISE EXCEPTION 'FORBIDDEN';
    END IF;
  ELSE
    PERFORM public.assert_member_admin_change(OLD, NEW);
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
-- ───────────────────────── soft-deleted kudos are admin-only ─────────────────────────
DROP POLICY kudos_select ON public.kudos;
CREATE POLICY kudos_select ON public.kudos FOR SELECT TO authenticated
  USING (public.is_member(workspace_id) AND (deleted_at IS NULL OR public.is_admin(workspace_id)));
DROP POLICY kudos_select_public ON public.kudos;
CREATE POLICY kudos_select_public ON public.kudos FOR SELECT TO anon, authenticated
  USING (deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM public.workspaces w WHERE w.id = workspace_id AND w.is_public));
--> statement-breakpoint
-- ───────────────────────── create_kudos / join_workspace refuse banned members ─────────────────────────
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

  INSERT INTO public.kudos (workspace_id, to_member, from_member, kind, note, flower)
    VALUES (p_workspace, p_to, v_from, p_kind, p_note, p_flower)
    RETURNING * INTO v_row;
  RETURN v_row;
END
$$;
--> statement-breakpoint
-- join_public_garden delegates here. A banned user whose member row was soft-deleted (for
-- example merged away) must not get a fresh one, so the ban is looked up on any row.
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
-- ───────────────────────── admin RPCs ─────────────────────────
-- SECURITY DEFINER: each checks is_admin() itself; the guard trigger does not run for them.
CREATE FUNCTION public.admin_create_kudos(
  p_workspace uuid, p_from uuid, p_to uuid, p_kind public.kind, p_note text, p_flower jsonb
) RETURNS public.kudos
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_note text := nullif(btrim(p_note), '');
  v_found int;
  v_row public.kudos;
BEGIN
  IF NOT public.is_admin(p_workspace) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF p_from IS NOT DISTINCT FROM p_to THEN
    RAISE EXCEPTION 'SELF_KUDOS';
  END IF;
  -- FOR SHARE: neither member can be soft-deleted before the insert commits.
  SELECT count(*) INTO v_found FROM (
    SELECT 1 FROM public.members
      WHERE id IN (p_from, p_to) AND workspace_id = p_workspace AND deleted_at IS NULL
      FOR SHARE) m;
  IF v_found <> 2 THEN
    RAISE EXCEPTION 'BAD_TARGET';
  END IF;
  IF char_length(v_note) > 80 THEN
    RAISE EXCEPTION 'NOTE_TOO_LONG';
  END IF;
  IF p_flower IS NULL OR jsonb_typeof(p_flower) <> 'object' OR octet_length(p_flower::text) > 2048 THEN
    RAISE EXCEPTION 'BAD_FLOWER';
  END IF;

  INSERT INTO public.kudos (workspace_id, to_member, from_member, kind, note, flower)
    VALUES (p_workspace, p_to, p_from, p_kind, v_note, p_flower)
    RETURNING * INTO v_row;
  RETURN v_row;
END
$$;
--> statement-breakpoint
CREATE FUNCTION public.admin_update_kudos(
  p_id uuid, p_from uuid, p_to uuid, p_kind public.kind, p_note text, p_flower jsonb
) RETURNS public.kudos
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_note text := nullif(btrim(p_note), '');
  v_old public.kudos;
  v_found int;
  v_row public.kudos;
BEGIN
  SELECT * INTO v_old FROM public.kudos WHERE id = p_id FOR UPDATE;
  -- Also covers a missing row: is_admin(NULL) is false.
  IF NOT public.is_admin(v_old.workspace_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF p_from IS NOT DISTINCT FROM p_to THEN
    RAISE EXCEPTION 'SELF_KUDOS';
  END IF;
  -- A member that was merged away may stay on an old kudos, but cannot be newly chosen.
  SELECT count(*) INTO v_found FROM (
    SELECT 1 FROM public.members
      WHERE id IN (p_from, p_to) AND workspace_id = v_old.workspace_id
        AND (deleted_at IS NULL OR id IN (v_old.from_member, v_old.to_member))
      FOR SHARE) m;
  IF v_found <> 2 THEN
    RAISE EXCEPTION 'BAD_TARGET';
  END IF;
  IF char_length(v_note) > 80 THEN
    RAISE EXCEPTION 'NOTE_TOO_LONG';
  END IF;
  IF p_flower IS NULL OR jsonb_typeof(p_flower) <> 'object' OR octet_length(p_flower::text) > 2048 THEN
    RAISE EXCEPTION 'BAD_FLOWER';
  END IF;

  UPDATE public.kudos
    SET from_member = p_from, to_member = p_to, kind = p_kind, note = v_note, flower = p_flower
    WHERE id = p_id
    RETURNING * INTO v_row;
  RETURN v_row;
END
$$;
--> statement-breakpoint
-- Soft delete (p_deleted) or restore, in bulk. Returns how many rows changed.
CREATE FUNCTION public.admin_set_kudos_deleted(p_ids uuid[], p_deleted boolean) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_count integer;
BEGIN
  IF p_ids IS NULL OR p_deleted IS NULL THEN
    RAISE EXCEPTION 'BAD_INPUT';
  END IF;
  IF cardinality(p_ids) > 500 THEN
    RAISE EXCEPTION 'TOO_MANY';
  END IF;
  IF EXISTS (SELECT 1 FROM public.kudos k WHERE k.id = ANY (p_ids) AND NOT public.is_admin(k.workspace_id)) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  UPDATE public.kudos
    SET deleted_at = CASE WHEN p_deleted THEN now() ELSE NULL END
    WHERE id = ANY (p_ids) AND (deleted_at IS NULL) = p_deleted;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END
$$;
--> statement-breakpoint
-- Permanent delete, only for rows that are already soft-deleted. Returns how many were removed.
CREATE FUNCTION public.admin_purge_kudos(p_ids uuid[]) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_count integer;
BEGIN
  IF p_ids IS NULL THEN
    RAISE EXCEPTION 'BAD_INPUT';
  END IF;
  IF cardinality(p_ids) > 500 THEN
    RAISE EXCEPTION 'TOO_MANY';
  END IF;
  IF EXISTS (SELECT 1 FROM public.kudos k WHERE k.id = ANY (p_ids) AND NOT public.is_admin(k.workspace_id)) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF EXISTS (SELECT 1 FROM public.kudos k WHERE k.id = ANY (p_ids) AND k.deleted_at IS NULL) THEN
    RAISE EXCEPTION 'NOT_DELETED';
  END IF;
  -- The deleted_at test is repeated: a restore may land between the check and here.
  DELETE FROM public.kudos WHERE id = ANY (p_ids) AND deleted_at IS NOT NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END
$$;
--> statement-breakpoint
-- A NULL argument leaves that field unchanged. Never touches user_id, email, island or palette.
CREATE FUNCTION public.admin_set_member(
  p_id uuid, p_display_name text, p_hidden boolean, p_role public.role, p_banned boolean
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_old public.members;
  v_new public.members;
BEGIN
  SELECT * INTO v_old FROM public.members WHERE id = p_id FOR UPDATE;
  -- Also covers a missing row: is_admin(NULL) is false.
  IF NOT public.is_admin(v_old.workspace_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  v_new := v_old;
  IF p_display_name IS NOT NULL THEN
    v_new.display_name := btrim(p_display_name);
    IF char_length(v_new.display_name) NOT BETWEEN 1 AND 40 THEN
      RAISE EXCEPTION 'INVALID_NAME';
    END IF;
  END IF;
  v_new.hidden := COALESCE(p_hidden, v_old.hidden);
  v_new.role := COALESCE(p_role, v_old.role);
  IF p_banned IS NOT NULL THEN
    v_new.banned_at := CASE WHEN p_banned THEN COALESCE(v_old.banned_at, now()) ELSE NULL END;
  END IF;

  PERFORM public.assert_member_admin_change(v_old, v_new);

  UPDATE public.members
    SET display_name = v_new.display_name, hidden = v_new.hidden, role = v_new.role,
      banned_at = v_new.banned_at
    WHERE id = p_id;
END
$$;
--> statement-breakpoint
-- Moves every kudos of p_remove to p_keep, then soft-deletes p_remove. A kudos between the two
-- would become a self-kudos, so those are soft-deleted instead (restorable).
CREATE FUNCTION public.admin_merge_members(p_keep uuid, p_remove uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_keep public.members;
  v_remove public.members;
  v_gone public.members;
BEGIN
  IF p_keep IS NULL OR p_remove IS NULL OR p_keep = p_remove THEN
    RAISE EXCEPTION 'BAD_TARGET';
  END IF;
  -- Locks both rows in a fixed order. create_kudos holds FOR SHARE on its members until it
  -- commits, so no kudos can slip in for p_remove once the lock is taken.
  PERFORM 1 FROM public.members WHERE id IN (p_keep, p_remove) ORDER BY id FOR UPDATE;
  SELECT * INTO v_keep FROM public.members WHERE id = p_keep;
  SELECT * INTO v_remove FROM public.members WHERE id = p_remove;
  -- Also covers a missing p_keep: is_admin(NULL) is false.
  IF NOT public.is_admin(v_keep.workspace_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_remove.id IS NULL OR v_remove.workspace_id <> v_keep.workspace_id OR v_keep.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'BAD_TARGET';
  END IF;

  v_gone := v_remove;
  v_gone.deleted_at := COALESCE(v_remove.deleted_at, now());
  PERFORM public.assert_member_admin_change(v_remove, v_gone);

  UPDATE public.kudos SET deleted_at = COALESCE(deleted_at, now())
    WHERE (from_member = p_keep AND to_member = p_remove) OR (from_member = p_remove AND to_member = p_keep);
  UPDATE public.kudos SET to_member = p_keep WHERE to_member = p_remove;
  UPDATE public.kudos SET from_member = p_keep WHERE from_member = p_remove;
  UPDATE public.members SET deleted_at = v_gone.deleted_at WHERE id = p_remove;
END
$$;
--> statement-breakpoint
-- banned_at (and user_id) are not readable by clients, so admins list members here.
CREATE FUNCTION public.admin_list_members(p_workspace uuid)
RETURNS TABLE (
  id uuid, display_name text, role public.role, hidden boolean, banned_at timestamptz,
  deleted_at timestamptz, created_at timestamptz, has_account boolean
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin(p_workspace) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  RETURN QUERY
    SELECT m.id, m.display_name, m.role, m.hidden, m.banned_at, m.deleted_at, m.created_at,
      m.user_id IS NOT NULL
    FROM public.members m
    WHERE m.workspace_id = p_workspace
    ORDER BY m.created_at, m.id;
END
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION
  public.assert_member_admin_change(public.members, public.members),
  public.admin_create_kudos(uuid, uuid, uuid, public.kind, text, jsonb),
  public.admin_update_kudos(uuid, uuid, uuid, public.kind, text, jsonb),
  public.admin_set_kudos_deleted(uuid[], boolean),
  public.admin_purge_kudos(uuid[]),
  public.admin_set_member(uuid, text, boolean, public.role, boolean),
  public.admin_merge_members(uuid, uuid),
  public.admin_list_members(uuid),
  public.touch_updated_at()
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.assert_member_admin_change(public.members, public.members),
  public.admin_create_kudos(uuid, uuid, uuid, public.kind, text, jsonb),
  public.admin_update_kudos(uuid, uuid, uuid, public.kind, text, jsonb),
  public.admin_set_kudos_deleted(uuid[], boolean),
  public.admin_purge_kudos(uuid[]),
  public.admin_set_member(uuid, text, boolean, public.role, boolean),
  public.admin_merge_members(uuid, uuid),
  public.admin_list_members(uuid)
  TO authenticated;
