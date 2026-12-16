import {
    getDistricts,
    getDistrictById
} from '../services/districtService.js';

async function main() {

    console.log('--- ALL DISTRICTS ---');

    const result = await getDistricts();

    if (result.error) {
        console.error(result.error);
        return;
    }

    console.table(result.data);

    console.log('--- DISTRICT BY ID ---');

    const district = await getDistrictById(1);

    if (district.error) {
        console.error(district.error);
        return;
    }

    console.log(district.data);
}

main();