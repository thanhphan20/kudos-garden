-- Keep the workspace and creation order fixed for client updates.
REVOKE UPDATE ON public.islands FROM anon, authenticated;
GRANT UPDATE (name, theme, deleted_at) ON public.islands TO authenticated;
CREATE POLICY islands_update ON public.islands FOR UPDATE TO authenticated
  USING (public.is_admin(workspace_id))
  WITH CHECK (public.is_admin(workspace_id));
--> statement-breakpoint
CREATE FUNCTION public.guard_island_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.name IS DISTINCT FROM OLD.name THEN
      NEW.name := btrim(NEW.name);
      IF public.contains_blocked_word(OLD.workspace_id, NEW.name) THEN
        RAISE EXCEPTION 'BLOCKED_WORDS';
      END IF;
    END IF;

    IF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
      -- Restoring an island uses the same limit as creating one.
      PERFORM pg_advisory_xact_lock(hashtextextended(OLD.workspace_id::text, 3));
      IF (SELECT count(*) FROM public.islands
        WHERE workspace_id = OLD.workspace_id AND deleted_at IS NULL) >= 8
      THEN
        RAISE EXCEPTION 'ISLAND_LIMIT';
      END IF;
    END IF;

    IF OLD.deleted_at IS NOT NULL OR NEW.deleted_at IS NULL THEN
      RETURN NEW;
    END IF;
  END IF;

  IF OLD.id = (SELECT id FROM public.islands WHERE workspace_id = OLD.workspace_id
      ORDER BY created_at, id LIMIT 1)
  THEN
    RAISE EXCEPTION 'ISLAND_IS_MAIN';
  END IF;
  IF EXISTS (SELECT 1 FROM public.members WHERE island_id = OLD.id AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'ISLAND_HAS_MEMBERS';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER islands_guard_change BEFORE UPDATE OR DELETE ON public.islands
  FOR EACH ROW EXECUTE FUNCTION public.guard_island_change();
--> statement-breakpoint
-- Check new assignments and member restores. The row lock conflicts with soft deletion,
-- so a concurrent write cannot leave an undeleted member on a deleted island.
CREATE FUNCTION public.guard_member_island() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL THEN
    RETURN NULL;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.deleted_at IS NULL
    AND OLD.island_id = NEW.island_id AND OLD.workspace_id = NEW.workspace_id
  THEN
    RETURN NULL;
  END IF;

  PERFORM 1 FROM public.islands
    WHERE id = NEW.island_id AND workspace_id = NEW.workspace_id AND deleted_at IS NULL
    FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ISLAND_UNAVAILABLE';
  END IF;
  RETURN NULL;
END
$$;
CREATE TRIGGER members_guard_island AFTER INSERT OR UPDATE OF island_id, workspace_id, deleted_at
  ON public.members FOR EACH ROW EXECUTE FUNCTION public.guard_member_island();
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.guard_island_change(), public.guard_member_island()
  FROM PUBLIC, anon, authenticated;
