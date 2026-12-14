-- Slugs are used in redirects: url-safe, and fixed once a client can see them.
ALTER TABLE public.workspaces ADD CONSTRAINT workspaces_slug_format
  CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
--> statement-breakpoint
CREATE FUNCTION public.guard_workspace_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') AND NEW.slug <> OLD.slug THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER workspaces_guard_update BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.guard_workspace_update();
--> statement-breakpoint
-- A missing key means the default. COALESCE: a JSON null must fail, not pass as unknown.
ALTER TABLE public.workspaces ADD CONSTRAINT workspaces_rules_bounds CHECK (
  jsonb_typeof(rules) = 'object'
  AND (NOT rules ? 'maxReceivePerDay' OR COALESCE(
    jsonb_typeof(rules -> 'maxReceivePerDay') = 'number' AND rules ->> 'maxReceivePerDay' ~ '^([1-9]|10)$', false))
  AND (NOT rules ? 'maxGivePerDay' OR COALESCE(
    jsonb_typeof(rules -> 'maxGivePerDay') = 'number' AND rules ->> 'maxGivePerDay' ~ '^([1-9]|1[0-9]|20)$', false))
  AND (NOT rules ? 'shoutsPerWeek' OR COALESCE(
    jsonb_typeof(rules -> 'shoutsPerWeek') = 'number' AND rules ->> 'shoutsPerWeek' ~ '^[0-7]$', false))
);
--> statement-breakpoint
ALTER TABLE public.kudos ADD CONSTRAINT kudos_flower_shape
  CHECK (jsonb_typeof(flower) = 'object' AND octet_length(flower::text) <= 2048);
ALTER TABLE public.members ADD CONSTRAINT members_display_name_length
  CHECK (char_length(display_name) BETWEEN 1 AND 40);
-- CASE: jsonb_array_length errors on a non-array, and AND does not guarantee order.
ALTER TABLE public.members ADD CONSTRAINT members_palette_shape
  CHECK (CASE WHEN jsonb_typeof(palette) = 'array' THEN jsonb_array_length(palette) <= 8 ELSE false END);
ALTER TABLE public.islands ADD CONSTRAINT islands_name_length
  CHECK (char_length(name) BETWEEN 1 AND 40);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.create_kudos(
  p_workspace uuid, p_to uuid, p_kind public.kind, p_note text, p_flower jsonb
) RETURNS public.kudos
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_from uuid;
  v_rules jsonb;
  v_day timestamptz := date_trunc('day', now() AT TIME ZONE 'utc') AT TIME ZONE 'utc';
  v_week timestamptz := date_trunc('week', now() AT TIME ZONE 'utc') AT TIME ZONE 'utc';
  v_row public.kudos;
BEGIN
  -- Serialises creation per workspace; every statement below then sees committed kudos
  -- (each takes a new snapshot under READ COMMITTED).
  PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace::text, 0));

  -- FOR SHARE: neither member can be soft-deleted before the insert commits.
  SELECT id INTO v_from FROM public.members
    WHERE workspace_id = p_workspace AND user_id = auth.uid() AND deleted_at IS NULL
    FOR SHARE;
  IF v_from IS NULL THEN
    RAISE EXCEPTION 'NOT_MEMBER';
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
