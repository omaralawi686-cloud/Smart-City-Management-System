import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

const CITIZEN_FIELDS = `
    citizen_id,
    user_id,
    full_name,
    phone,
    address,
    district_id,
    district:districts!fk_citizens_district(name)
`;

/**
 * Retrieve citizens with their district information.
 * Sensitive account fields are excluded.
 */
export async function getCitizens() {
    return run(
        supabase
            .from('citizens')
            .select(CITIZEN_FIELDS)
            .order('full_name', { ascending: true })
    );
}

export async function getCitizenById(citizenId) {
    return run(
        supabase
            .from('citizens')
            .select(CITIZEN_FIELDS)
            .eq('citizen_id', citizenId)
            .single()
    );
}

export async function getCitizensByDistrict(districtId) {
    return run(
        supabase
            .from('citizens')
            .select(CITIZEN_FIELDS)
            .eq('district_id', districtId)
            .order('full_name', { ascending: true })
    );
}

export async function createCitizen(citizen) {
    return run(
        supabase
            .from('citizens')
            .insert({
                user_id: Number(citizen.user_id),
                national_id: citizen.national_id,
                full_name: citizen.full_name,
                phone: citizen.phone ?? null,
                address: citizen.address ?? null,
                district_id: Number(citizen.district_id)
            })
            .select(CITIZEN_FIELDS)
            .single()
    );
}

export async function updateCitizen(citizenId, updates) {
    return run(
        supabase
            .from('citizens')
            .update(updates)
            .eq('citizen_id', citizenId)
            .select(CITIZEN_FIELDS)
            .single()
    );
}
