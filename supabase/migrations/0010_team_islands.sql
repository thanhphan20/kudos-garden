ALTER TABLE "islands" ADD COLUMN "theme" text DEFAULT 'farm' NOT NULL;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "island_chosen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "islands" ADD CONSTRAINT "islands_theme_check" CHECK ("islands"."theme" IN (
    'farm', 'orchard', 'fairy', 'lake', 'meadow', 'camp',
    'zen', 'tropical', 'lighthouse', 'greenhouse', 'snow', 'oasis'
  ));
--> statement-breakpoint
-- Islands already have a table-level SELECT grant. Members have a column list.
GRANT SELECT (island_chosen_at) ON public.members TO anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION public.create_island(p_workspace uuid, p_name text, p_theme text, p_colour text)
RETURNS public.islands
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := btrim(p_name);
  v_member uuid;
  v_banned timestamptz;
  v_island public.islands;
BEGIN
  -- Concurrent creations share the same workspace limit.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace::text, 3));

  SELECT id, banned_at INTO v_member, v_banned FROM public.members
    WHERE workspace_id = p_workspace AND user_id = auth.uid() AND deleted_at IS NULL
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_banned IS NOT NULL THEN
    RAISE EXCEPTION 'BANNED';
  END IF;
  IF (SELECT count(*) FROM public.islands
    WHERE workspace_id = p_workspace AND deleted_at IS NULL) >= 8
  THEN
    RAISE EXCEPTION 'ISLAND_LIMIT';
  END IF;
  IF public.contains_blocked_word(p_workspace, v_name) THEN
    RAISE EXCEPTION 'BLOCKED_WORDS';
  END IF;

  INSERT INTO public.islands (workspace_id, name, theme, colour, position, created_at)
    VALUES (p_workspace, v_name, p_theme, p_colour, '{"x":0,"z":0}', clock_timestamp())
    RETURNING * INTO v_island;
  UPDATE public.members SET island_id = v_island.id, island_chosen_at = now()
    WHERE id = v_member;
  RETURN v_island;
END
$$;
--> statement-breakpoint
CREATE FUNCTION public.choose_island(p_island uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_workspace uuid;
  v_member uuid;
  v_banned timestamptz;
BEGIN
  SELECT workspace_id INTO v_workspace FROM public.islands
    WHERE id = p_island AND deleted_at IS NULL AND public.is_member(workspace_id)
    FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  SELECT id, banned_at INTO v_member, v_banned FROM public.members
    WHERE workspace_id = v_workspace AND user_id = auth.uid() AND deleted_at IS NULL
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_banned IS NOT NULL THEN
    RAISE EXCEPTION 'BANNED';
  END IF;

  UPDATE public.members SET island_id = p_island, island_chosen_at = now()
    WHERE id = v_member;
END
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.create_island(uuid, text, text, text), public.choose_island(uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_island(uuid, text, text, text), public.choose_island(uuid)
  TO authenticated;
