ALTER TABLE "workspaces" ADD COLUMN "is_public" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
-- 'garden' is the default workspace. It may already exist (created by hand or seed.sql): never add a second.
INSERT INTO public.workspaces (name, slug, rules)
  VALUES ('Kudos Garden', 'garden', '{"maxReceivePerDay":5,"maxGivePerDay":10,"shoutsPerWeek":2}')
  ON CONFLICT (slug) DO NOTHING;
UPDATE public.workspaces SET is_public = true WHERE slug = 'garden';
INSERT INTO public.islands (workspace_id, name, colour, position)
  SELECT id, 'Main island', '#4f6a33', '{"x":0,"z":0}' FROM public.workspaces w
  WHERE slug = 'garden' AND NOT EXISTS (SELECT 1 FROM public.islands i WHERE i.workspace_id = w.id AND i.deleted_at IS NULL);
--> statement-breakpoint
-- Public gardens are readable without signing in; writes keep their membership checks.
CREATE POLICY workspaces_select_public ON public.workspaces FOR SELECT TO anon, authenticated
  USING (is_public);
CREATE POLICY islands_select_public ON public.islands FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.workspaces w WHERE w.id = workspace_id AND w.is_public));
CREATE POLICY members_select_public ON public.members FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.workspaces w WHERE w.id = workspace_id AND w.is_public));
CREATE POLICY kudos_select_public ON public.kudos FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.workspaces w WHERE w.id = workspace_id AND w.is_public));
--> statement-breakpoint
-- Nobody reads another person's user_id or email: column grants, and definer
-- functions for the checks that used to read user_id as the caller.
REVOKE SELECT ON public.members FROM anon, authenticated;
GRANT SELECT (id, workspace_id, display_name, role, island_id, palette, hidden, deleted_at, created_at)
  ON public.members TO anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION public.my_member_id(ws uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT id FROM public.members
    WHERE workspace_id = ws AND user_id = auth.uid() AND deleted_at IS NULL
$$;
--> statement-breakpoint
DROP POLICY seen_marks_own ON public.seen_marks;
CREATE POLICY seen_marks_own ON public.seen_marks FOR ALL TO authenticated
  USING (member_id IN (SELECT public.my_member_id(w.id) FROM public.workspaces w))
  WITH CHECK (member_id IN (SELECT public.my_member_id(w.id) FROM public.workspaces w));
--> statement-breakpoint
CREATE FUNCTION public.is_owner(ws uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = ws AND user_id = auth.uid() AND deleted_at IS NULL AND role = 'owner')
$$;
--> statement-breakpoint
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
  -- Only an owner may grant the owner role or change another owner's row.
  ELSIF (NEW.role = 'owner' AND OLD.role <> 'owner'
      OR OLD.role = 'owner' AND OLD.user_id IS DISTINCT FROM auth.uid())
    AND NOT public.is_owner(OLD.workspace_id)
  THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
-- Clients may not publish a workspace either.
CREATE OR REPLACE FUNCTION public.guard_workspace_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated')
    AND (NEW.slug <> OLD.slug OR NEW.is_public <> OLD.is_public)
  THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE FUNCTION public.join_public_garden(p_display_name text) RETURNS public.workspaces
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT * FROM public.join_workspace(
    (SELECT invite_code FROM public.workspaces WHERE slug = 'garden' AND is_public), p_display_name)
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.my_member_id(uuid), public.is_owner(uuid), public.join_public_garden(text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_member_id(uuid), public.is_owner(uuid), public.join_public_garden(text)
  TO authenticated;
