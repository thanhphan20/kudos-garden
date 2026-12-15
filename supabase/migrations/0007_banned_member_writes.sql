-- Banned members keep read access but may not add placeholder members or edit their own row.
CREATE FUNCTION public.is_active_member(ws uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.members
    WHERE workspace_id = ws AND user_id = auth.uid() AND deleted_at IS NULL AND banned_at IS NULL)
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.is_active_member(uuid) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.is_active_member(uuid) TO authenticated;
--> statement-breakpoint
ALTER POLICY members_insert ON public.members
  WITH CHECK (
    public.is_active_member(workspace_id)
    AND user_id IS NULL AND role = 'member' AND deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM public.islands i
      WHERE i.id = members.island_id AND i.workspace_id = members.workspace_id)
  );
--> statement-breakpoint
ALTER POLICY members_update_own ON public.members
  USING (user_id = auth.uid() AND deleted_at IS NULL AND public.is_active_member(workspace_id))
  WITH CHECK (user_id = auth.uid() AND public.is_active_member(workspace_id));
