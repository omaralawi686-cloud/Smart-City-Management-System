/**
 * Convert any Supabase / network / JS error into a readable string.
 * Services can return either a string or a PostgrestError object depending
 * on how they were written, so every UI error path goes through here.
 */
export function getErrorMessage(error) {
    if (!error) return '';
    if (typeof error === 'string') return error;
    if (typeof error.message === 'string' && error.message) {
        if (error.code === '42501' || /row-level security|permission denied/i.test(error.message)) {
            return 'Your account does not have permission to perform this action.';
        }
        return error.message;
    }
    if (typeof error.error_description === 'string') return error.error_description;
    if (typeof error.details === 'string' && error.details) return error.details;
    if (typeof error.hint === 'string' && error.hint) return error.hint;
    try {
        return JSON.stringify(error);
    } catch {
        return 'An unknown error occurred';
    }
}

/**
 * Run a Supabase query builder and always return { data, error: string|null }.
 * This normalises the inconsistent error shapes used across service files.
 */
export async function run(query) {
    try {
        const { data, error } = await query;
        if (error) {
            return { data: null, error: getErrorMessage(error) };
        }
        return { data, error: null };
    } catch (err) {
        return { data: null, error: getErrorMessage(err) };
    }
}
