ALTER TABLE "workspaces" ADD COLUMN "invite_code" text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "members_workspace_user_active" ON "members" USING btree ("workspace_id","user_id") WHERE "members"."user_id" IS NOT NULL AND "members"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_invite_code_unique" UNIQUE("invite_code");
--> statement-breakpoint
CREATE FUNCTION public.create_workspace(p_name text, p_display_name text) RETURNS public.workspaces
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := btrim(p_name);
  v_display text := btrim(p_display_name);
  v_base text;
  v_slug text;
  v_island uuid;
  v_ws public.workspaces;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;
  IF COALESCE(char_length(v_name) NOT BETWEEN 1 AND 60, true)
    OR COALESCE(char_length(v_display) NOT BETWEEN 1 AND 40, true)
  THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;

  -- NFD splits accents off so they can be dropped; đ has no decomposition.
  v_base := regexp_replace(normalize(translate(lower(v_name), 'đĐ', 'dd'), NFD), '[̀-ͯ]', '', 'g');
  v_base := btrim(left(btrim(regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'), '-'), 40), '-');
  IF v_base = '' THEN
    v_base := 'garden';
  END IF;
  -- Top-level app routes cannot be slugs.
  v_slug := v_base;
  IF v_slug IN ('join', 'dev', 'api') THEN
    v_slug := v_base || '-' || left(replace(gen_random_uuid()::text, '-', ''), 6);
  END IF;

  LOOP
    INSERT INTO public.workspaces (name, slug, rules)
      VALUES (v_name, v_slug, '{"maxReceivePerDay":5,"maxGivePerDay":10,"shoutsPerWeek":2}')
      ON CONFLICT (slug) DO NOTHING
      RETURNING * INTO v_ws;
    EXIT WHEN v_ws.id IS NOT NULL;
    v_slug := v_base || '-' || left(replace(gen_random_uuid()::text, '-', ''), 6);
  END LOOP;

  INSERT INTO public.islands (workspace_id, name, colour, position)
    VALUES (v_ws.id, 'Main island', '#4f6a33', '{"x":0,"z":0}')
    RETURNING id INTO v_island;
  INSERT INTO public.members (workspace_id, user_id, display_name, role, island_id, palette)
    VALUES (v_ws.id, auth.uid(), v_display, 'owner', v_island, '["#f2c14e","#d9623b","#4f6a33"]');
  RETURN v_ws;
END
$$;
--> statement-breakpoint
CREATE FUNCTION public.join_workspace(p_code text, p_display_name text) RETURNS public.workspaces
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
REVOKE EXECUTE ON FUNCTION public.create_workspace(text, text), public.join_workspace(text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_workspace(text, text), public.join_workspace(text, text)
  TO authenticated;
