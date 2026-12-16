import { getCitizens, getCitizenById } from '../services/citizenService.js';

async function main() {
    const citizens = await getCitizens();

    if (citizens.error) {
        console.error(citizens.error);
        return;
    }

    console.table(citizens.data);

    if (citizens.data.length > 0) {
        const citizen = await getCitizenById(
            citizens.data[0].citizen_id
        );

        console.log('Single citizen:', citizen);
    }
}

main();