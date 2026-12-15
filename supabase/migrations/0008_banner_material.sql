ALTER TABLE public.banners ADD COLUMN material text NOT NULL DEFAULT 'straw'
  CHECK (material IN ('straw', 'wood', 'hedge', 'flowers'));
