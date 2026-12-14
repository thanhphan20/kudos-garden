-- Guests sign in anonymously: they get the `authenticated` role and auth.uid() is their id.
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.islands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seen_marks ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
-- SECURITY DEFINER so that policies on members can look at members without recursing.
CREATE FUNCTION public.is_member(ws uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = ws AND user_id = auth.uid() AND deleted_at IS NULL)
$$;
--> statement-breakpoint
CREATE FUNCTION public.is_admin(ws uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = ws AND user_id = auth.uid() AND deleted_at IS NULL
      AND role IN ('owner', 'admin'))
$$;
--> statement-breakpoint
CREATE POLICY workspaces_select ON public.workspaces FOR SELECT TO authenticated
  USING (public.is_member(id));
CREATE POLICY workspaces_update_admin ON public.workspaces FOR UPDATE TO authenticated
  USING (public.is_admin(id)) WITH CHECK (public.is_admin(id));
CREATE POLICY islands_select ON public.islands FOR SELECT TO authenticated
  USING (public.is_member(workspace_id));
CREATE POLICY members_select ON public.members FOR SELECT TO authenticated
  USING (public.is_member(workspace_id));
CREATE POLICY members_insert ON public.members FOR INSERT TO authenticated
  WITH CHECK (
    public.is_member(workspace_id)
    AND user_id IS NULL AND role = 'member' AND deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM public.islands i
      WHERE i.id = members.island_id AND i.workspace_id = members.workspace_id)
  );
CREATE POLICY members_update_own ON public.members FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND deleted_at IS NULL AND public.is_member(workspace_id))
  WITH CHECK (user_id = auth.uid() AND public.is_member(workspace_id));
CREATE POLICY members_update_admin ON public.members FOR UPDATE TO authenticated
  USING (public.is_admin(workspace_id)) WITH CHECK (public.is_admin(workspace_id));
CREATE POLICY kudos_select ON public.kudos FOR SELECT TO authenticated
  USING (public.is_member(workspace_id));
CREATE POLICY seen_marks_own ON public.seen_marks FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.members m
    WHERE m.id = member_id AND m.user_id = auth.uid() AND m.deleted_at IS NULL))
  WITH CHECK (EXISTS (SELECT 1 FROM public.members m
    WHERE m.id = member_id AND m.user_id = auth.uid() AND m.deleted_at IS NULL));
--> statement-breakpoint
-- Kudos are only written through create_kudos().
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.kudos FROM anon, authenticated;
--> statement-breakpoint
-- RLS cannot restrict columns, so a trigger does. SECURITY INVOKER: current_user is the
-- caller's role, and server-side roles are not restricted.
CREATE FUNCTION public.guard_member_update() RETURNS trigger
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
  -- Only an owner may grant the owner role or change another owner's row.
  ELSIF (NEW.role = 'owner' AND OLD.role <> 'owner'
      OR OLD.role = 'owner' AND OLD.user_id IS DISTINCT FROM auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.members
      WHERE workspace_id = OLD.workspace_id AND user_id = auth.uid()
        AND role = 'owner' AND deleted_at IS NULL)
  THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER members_guard_update BEFORE UPDATE ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.guard_member_update();
--> statement-breakpoint
CREATE FUNCTION public.create_kudos(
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
  SELECT id INTO v_from FROM public.members
    WHERE workspace_id = p_workspace AND user_id = auth.uid() AND deleted_at IS NULL;
  IF v_from IS NULL THEN
    RAISE EXCEPTION 'NOT_MEMBER';
  END IF;

  -- Serialises creation per workspace; the counts below then see every committed kudos
  -- (each statement takes a new snapshot under READ COMMITTED).
  PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace::text, 0));

  IF NOT EXISTS (SELECT 1 FROM public.members
    WHERE id = p_to AND workspace_id = p_workspace AND deleted_at IS NULL)
  THEN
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
-- Supabase grants EXECUTE to anon by default, so revoke from it as well as from PUBLIC.
REVOKE EXECUTE ON FUNCTION public.is_member(uuid), public.is_admin(uuid),
  public.create_kudos(uuid, uuid, public.kind, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_member(uuid), public.is_admin(uuid),
  public.create_kudos(uuid, uuid, public.kind, text, jsonb) TO authenticated;
