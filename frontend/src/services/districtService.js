import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

const DISTRICT_FIELDS = 'district_id, name, population, area_km2, population_density';

export async function getDistricts() {
    return run(
        supabase
            .from('districts')
            .select(DISTRICT_FIELDS)
            .order('district_id', { ascending: true })
    );
}

export async function getDistrictById(id) {
    return run(
        supabase
            .from('districts')
            .select(DISTRICT_FIELDS)
            .eq('district_id', id)
            .single()
    );
}
