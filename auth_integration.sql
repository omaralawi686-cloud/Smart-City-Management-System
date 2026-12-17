-- Link application users to Supabase Auth

ALTER TABLE public.users
ADD COLUMN auth_user_id UUID UNIQUE;

ALTER TABLE public.users
ADD CONSTRAINT fk_users_auth
FOREIGN KEY (auth_user_id)
REFERENCES auth.users(id)
ON DELETE SET NULL;



BEGIN;

-- Create a private schema
CREATE SCHEMA IF NOT EXISTS smart_city_private;

REVOKE ALL ON SCHEMA smart_city_private
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA smart_city_private
TO authenticated;


-- Get the current user's application role
CREATE OR REPLACE FUNCTION smart_city_private.get_current_user_role()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_role TEXT;
BEGIN
    SELECT r.role_name INTO v_role
    FROM public.users u
    JOIN public.roles r
        ON u.role_id = r.role_id
    WHERE u.auth_user_id = auth.uid()
    AND u.is_active = TRUE;

    RETURN v_role;
END;
$$;


-- Configure execution privileges
REVOKE EXECUTE
ON FUNCTION smart_city_private.get_current_user_role()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE
ON FUNCTION smart_city_private.get_current_user_role()
TO authenticated;

COMMIT;