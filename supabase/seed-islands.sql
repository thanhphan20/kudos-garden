-- Demo team islands for the public "garden" workspace: six themed islands, with its placeholder members
-- (no user_id) dealt two to an island. Real accounts stay on the main island. Safe to run again.
WITH ws AS (SELECT id FROM public.workspaces WHERE slug = 'garden'),
themes(n, name, theme, colour) AS (VALUES
  (1, 'Zen Garden', 'zen', '#e9a9b4'),
  (2, 'Snow Isle', 'snow', '#a4c9e6'),
  (3, 'Tropical Isle', 'tropical', '#4d9a7c'),
  (4, 'Oasis', 'oasis', '#c99872'),
  (5, 'Lighthouse Point', 'lighthouse', '#3d4a63'),
  (6, 'Greenhouse', 'greenhouse', '#8fa95e'))
INSERT INTO public.islands (workspace_id, name, theme, colour, position, created_at)
SELECT ws.id, t.name, t.theme, t.colour, '{"x":0,"z":0}', now() + t.n * interval '1 second'
FROM ws, themes t
WHERE NOT EXISTS (SELECT 1 FROM public.islands i WHERE i.workspace_id = ws.id AND i.name = t.name AND i.deleted_at IS NULL);

WITH ws AS (SELECT id FROM public.workspaces WHERE slug = 'garden'),
isl AS (
  SELECT i.id, row_number() OVER (ORDER BY i.created_at, i.id) - 1 AS k
  FROM public.islands i, ws
  WHERE i.workspace_id = ws.id AND i.deleted_at IS NULL AND i.theme <> 'farm'),
guests AS (
  SELECT m.id, (row_number() OVER (ORDER BY m.created_at, m.id) - 1) / 2 AS k
  FROM public.members m, ws
  WHERE m.workspace_id = ws.id AND m.deleted_at IS NULL AND m.user_id IS NULL)
UPDATE public.members m SET island_id = isl.id, island_chosen_at = now()
FROM guests g JOIN isl ON isl.k = g.k
WHERE m.id = g.id;
