-- Demo data for the shared default garden (slug 'garden'). Idempotent: skips if the garden already has kudos.
-- Flowers follow FlowerSchema in src/lib/ai/flower.ts.
DO $$
DECLARE
  v_ws uuid;
  v_island uuid;
  v_names text[] := ARRAY['Lily','Max','Ava','Hannah','Kevin','Tess','Ben','Maya','Dylan','Nora','Tom','Violet'];
  v_palettes jsonb[] := ARRAY[
    '["#f2c14e","#d9623b","#4f6a33"]','["#e8a0bf","#a8411f","#4f6a33"]','["#7fb3d5","#f2c14e","#2b2a27"]',
    '["#d9623b","#f6e7c1","#4f6a33"]','["#b39ddb","#f2c14e","#5d5a54"]','["#f28c6b","#fff1d0","#4f6a33"]']::jsonb[];
  v_notes text[] := ARRAY[
    'Thanks for the midnight PR review!','Your demo slides today were amazing','Thanks for unblocking the deploy',
    'You saved the whole sprint','Pairing with you was so much fun','Thanks for the morning coffee',
    'Great onboarding docs','Lightning-fast production fix',NULL,NULL,
    'Always patient with my questions','The new design looks beautiful','Shipped it! 🚀','Thanks for covering my on-call shift'];
  v_species text[] := ARRAY['daisy','tulip','poppy','cosmos','anemone'];
  v_shapes text[] := ARRAY['round','pointed','heart','long'];
  v_centers text[] := ARRAY['dotted','solid','ring'];
  v_members uuid[];
  v_from uuid; v_to uuid; v_kind public.kind; v_pal jsonb; v_flower jsonb; v_sp text;
  i int;
BEGIN
  SELECT id INTO v_ws FROM public.workspaces WHERE slug = 'garden';
  IF v_ws IS NULL THEN
    INSERT INTO public.workspaces (name, slug, rules)
      VALUES ('Kudos Garden', 'garden', '{"maxReceivePerDay":5,"maxGivePerDay":10,"shoutsPerWeek":2}')
      RETURNING id INTO v_ws;
  END IF;
  IF EXISTS (SELECT 1 FROM public.kudos WHERE workspace_id = v_ws) THEN
    RETURN;
  END IF;

  SELECT id INTO v_island FROM public.islands WHERE workspace_id = v_ws AND deleted_at IS NULL ORDER BY created_at LIMIT 1;
  IF v_island IS NULL THEN
    INSERT INTO public.islands (workspace_id, name, colour, position)
      VALUES (v_ws, 'Main island', '#4f6a33', '{"x":0,"z":0}') RETURNING id INTO v_island;
  END IF;

  FOR i IN 1..array_length(v_names, 1) LOOP
    INSERT INTO public.members (workspace_id, display_name, island_id, palette)
      VALUES (v_ws, v_names[i], v_island, v_palettes[1 + (i % array_length(v_palettes, 1))]);
  END LOOP;
  SELECT array_agg(id ORDER BY created_at, id) INTO v_members FROM public.members WHERE workspace_id = v_ws;

  PERFORM setseed(0.42);
  FOR i IN 1..90 LOOP
    v_from := v_members[1 + floor(random() * array_length(v_members, 1))::int];
    -- Skew recipients so plots differ in size.
    LOOP
      v_to := v_members[1 + floor(power(random(), 1.6) * array_length(v_members, 1))::int];
      EXIT WHEN v_to <> v_from;
    END LOOP;
    v_kind := CASE WHEN random() < 0.12 THEN 'shout' WHEN random() < 0.35 THEN 'kudos' ELSE 'thanks' END;
    SELECT palette INTO v_pal FROM public.members WHERE id = v_to;
    v_sp := CASE WHEN v_kind = 'shout' THEN (ARRAY['sunflower','beanstalk'])[1 + floor(random() * 2)::int]
                 ELSE v_species[1 + floor(random() * 5)::int] END;
    v_flower := jsonb_build_object(
      'species', v_sp,
      'petals', CASE WHEN v_kind = 'kudos' THEN 10 + floor(random() * 15)::int ELSE 5 + floor(random() * 12)::int END,
      'petalShape', v_shapes[1 + floor(random() * 4)::int],
      'colors', jsonb_build_array(v_pal -> floor(random() * 2)::int, v_pal -> 2),
      'height', round((CASE WHEN v_kind = 'kudos' THEN 0.9 + random() * 0.6 ELSE 0.4 + random() * 0.8 END)::numeric, 2),
      'center', v_centers[1 + floor(random() * 3)::int],
      'seed', floor(random() * 2147483647)::bigint);
    INSERT INTO public.kudos (workspace_id, to_member, from_member, kind, note, flower, created_at)
      VALUES (v_ws, v_to, v_from, v_kind, v_notes[1 + floor(random() * array_length(v_notes, 1))::int], v_flower,
              now() - (random() * interval '28 days'));
  END LOOP;
END
$$;
