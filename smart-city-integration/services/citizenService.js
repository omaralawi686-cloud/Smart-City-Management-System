import { supabase } from '../config/supabaseClient.js';

/**
 * Retrieve citizens with their district information.
 * Sensitive account fields are excluded.
 */
export async function getCitizens() {
    const { data, error } = await supabase
        .from('citizens')
        .select(`
            citizen_id,
            full_name,
            phone,
            address,
            district:districts!fk_citizens_district(name)
        `)
        .order('full_name');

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
 * Retrieve one citizen by ID.
 */
export async function getCitizenById(citizenId) {
    const { data, error } = await supabase
        .from('citizens')
        .select(`
            citizen_id,
            full_name,
            phone,
            address,
            district_id,
            district:districts!fk_citizens_district(name)
        `)
        .eq('citizen_id', citizenId)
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