import { supabase } from '../config/supabaseClient.js';

async function testConnection() {
    const { data, error } = await supabase
        .from('districts')
        .select('*')
        .limit(5);

    if (error) {
        console.error('Connection failed:', error.message);
        return;
    }

    console.log('Connection successful!');
    console.log(data);
}

testConnection();