import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

const DEPARTMENT_FIELDS = 'department_id, name, description';

export async function getDepartments() {
    return run(
        supabase
            .from('departments')
            .select(DEPARTMENT_FIELDS)
            .order('name', { ascending: true })
    );
}

export async function getDepartmentById(id) {
    return run(
        supabase
            .from('departments')
            .select(DEPARTMENT_FIELDS)
            .eq('department_id', id)
            .single()
    );
}
