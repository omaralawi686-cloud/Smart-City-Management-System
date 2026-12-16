import { supabase } from '../config/supabaseClient.js';

/**
 * Retrieve all districts.
 */
export async function getDistricts() {
    const { data, error } = await supabase
        .from('districts')
        .select('*')
        .order('district_id', { ascending: true });

    if (error) {
        return {
            data: null,
            error: error.message
        };
    }

    return {
        data,
        error: null
    };
}

/**
 * Retrieve a district by its ID.
 */
export async function getDistrictById(id) {
    const { data, error } = await supabase
        .from('districts')
        .select('*')
        .eq('district_id', id)
        .single();

    if (error) {
        return {
            data: null,
            error: error.message
        };
    }

    return {
        data,
        error: null
    };
}
