-- Makes one email/password user the OWNER of the default garden (slug 'garden').
-- NOT a migration: run it by hand, once per owner, after applying migration 0005_admin.sql.
-- Safe to run again: it updates the existing member row instead of adding another.
--
-- Steps
--   1. Supabase dashboard → Authentication → Users → "Add user" → "Create new user".
--      Enter the owner's email and a strong password and tick "Auto Confirm User".
--      (Authentication → Sign In / Providers: the Email provider must be enabled. Consider
--      turning OFF "Allow new users to sign up" for email so nobody else can register;
--      anonymous guest sign-in is a separate switch and must stay on.)
--   2. Dashboard → SQL Editor → paste this file and replace REPLACE_WITH_OWNER_EMAIL below
--      with that email (keep the quotes). With psql you can instead run:
--        psql "$DATABASE_URL" -v owner_email=you@example.com -f supabase/bootstrap-owner.sql
--      after changing the v_email line to  v_email text := lower(btrim(:'owner_email'));
--   3. Run it. It prints a NOTICE saying whether it created or updated the member row.
--   4. Open /admin/login on the site and sign in with that email and password.
--
-- The SQL editor runs as a privileged role, so the member guard triggers do not apply here.
DO $$
DECLARE
  v_email text := lower(btrim('REPLACE_WITH_OWNER_EMAIL'));   -- <-- replace this
  v_user uuid;
  v_ws uuid;
  v_island uuid;
BEGIN
  IF v_email = '' OR v_email = lower('REPLACE_WITH_OWNER_EMAIL') THEN
    RAISE EXCEPTION 'Replace REPLACE_WITH_OWNER_EMAIL with the owner''s email first.';
  END IF;

  SELECT id INTO v_user FROM auth.users
    WHERE lower(email) = v_email AND is_anonymous IS NOT TRUE;
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'No email user % in auth.users. Create it in Authentication → Users first.', v_email;
  END IF;

  SELECT id INTO v_ws FROM public.workspaces WHERE slug = 'garden';
  IF v_ws IS NULL THEN
    RAISE EXCEPTION 'Workspace "garden" not found. Apply migration 0004_default_garden.sql first.';
  END IF;

  UPDATE public.members
    SET role = 'owner', deleted_at = NULL, banned_at = NULL
    WHERE workspace_id = v_ws AND user_id = v_user AND deleted_at IS NULL;
  IF FOUND THEN
    RAISE NOTICE 'Updated the existing member of % to owner.', v_email;
    RETURN;
  END IF;

  SELECT id INTO v_island FROM public.islands
    WHERE workspace_id = v_ws AND deleted_at IS NULL ORDER BY created_at, id LIMIT 1;
  IF v_island IS NULL THEN
    RAISE EXCEPTION 'Workspace "garden" has no island.';
  END IF;

  -- Display name: the part before @, at most 40 characters. The plot starts hidden so the admin
  -- account doesn't show up in the garden; rename or unhide it in /admin/members.
  INSERT INTO public.members (workspace_id, user_id, display_name, role, island_id, palette, hidden)
    VALUES (v_ws, v_user, left(split_part(v_email, '@', 1), 40), 'owner', v_island,
      '["#f2c14e","#d9623b","#4f6a33"]', true);
  RAISE NOTICE 'Created an owner member for %.', v_email;
END
$$;
