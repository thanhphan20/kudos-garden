-- Admins add an island without joining it (create_island also moves the caller onto it).
-- Theme and colour are validated by the islands_theme_check and islands_colour_hex constraints.
CREATE FUNCTION public.admin_create_island(p_workspace uuid, p_name text, p_theme text, p_colour text)
RETURNS public.islands
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := btrim(p_name);
  v_island public.islands;
BEGIN
  IF NOT public.is_admin(p_workspace) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  -- Same lock as create_island and island restore, so the limit holds under concurrency.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace::text, 3));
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
  RETURN v_island;
END
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.admin_create_island(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_island(uuid, text, text, text) TO authenticated;
