import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

// Password hashes are never selected by frontend services.
const USER_FIELDS = `
    user_id,
    username,
    email,
    is_active,
    created_at,
    role:roles!fk_users_role(role_name)
`;

export async function getUsers() {
    return run(
        supabase
            .from('users')
            .select(USER_FIELDS)
            .order('username', { ascending: true })
    );
}

export async function getRoles() {
    return run(
        supabase
            .from('roles')
            .select('role_id, role_name, description')
            .order('role_id', { ascending: true })
    );
}
