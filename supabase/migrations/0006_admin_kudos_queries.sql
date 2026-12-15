-- Composable with the normal kudos filters and pagination. The caller's RLS applies.
CREATE FUNCTION public.admin_search_kudos(p_workspace uuid, p_search text)
RETURNS SETOF public.kudos
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT k.*
  FROM public.kudos k
  JOIN public.members giver ON giver.id = k.from_member AND giver.workspace_id = k.workspace_id
  JOIN public.members receiver ON receiver.id = k.to_member AND receiver.workspace_id = k.workspace_id
  WHERE k.workspace_id = p_workspace AND public.is_admin(p_workspace)
    AND (
      strpos(lower(k.note), lower(p_search)) > 0
      OR strpos(lower(giver.display_name), lower(p_search)) > 0
      OR strpos(lower(receiver.display_name), lower(p_search)) > 0
      OR strpos(k.kind::text, lower(p_search)) > 0
    );
$$;
--> statement-breakpoint
-- Include soft-deleted kudos, since merging also moves those. The total counts a row once
-- even when both endpoints reference the same member after a previous merge.
CREATE FUNCTION public.admin_member_kudos_counts(p_workspace uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT coalesce(jsonb_object_agg(counts.member_id, to_jsonb(counts) - 'member_id'), '{}'::jsonb)
  FROM (
    SELECT involved.member_id,
      count(*) FILTER (WHERE k.from_member = involved.member_id) AS given,
      count(*) FILTER (WHERE k.to_member = involved.member_id) AS received,
      count(*) AS total
    FROM public.kudos k
    CROSS JOIN LATERAL (
      SELECT k.from_member AS member_id UNION SELECT k.to_member
    ) involved
    WHERE k.workspace_id = p_workspace AND public.is_admin(p_workspace)
    GROUP BY involved.member_id
  ) counts;
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION
  public.admin_search_kudos(uuid, text),
  public.admin_member_kudos_counts(uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.admin_search_kudos(uuid, text),
  public.admin_member_kudos_counts(uuid)
  TO authenticated;
