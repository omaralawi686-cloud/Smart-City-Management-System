import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

const AUDIT_FIELDS = 'log_id, user_id, table_name, action, record_id, changed_by, changed_at';

export async function getAuditLogs(limit = 100) {
    return run(
        supabase
            .from('audit_log')
            .select(AUDIT_FIELDS)
            .order('changed_at', { ascending: false })
            .limit(limit)
    );
}
