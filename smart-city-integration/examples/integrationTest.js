import { getDistricts } from '../services/districtService.js';
import { getCitizens } from '../services/citizenService.js';
import { getEmployees } from '../services/employeeService.js';
import { getIotDevices } from '../services/iotDeviceService.js';
import { getMaintenanceTasks } from '../services/maintenanceService.js';
import { getServiceRequests } from '../services/serviceRequestService.js';

async function testService(name, serviceFunction) {
    console.log(`\n--- ${name} ---`);

    const { data, error } = await serviceFunction();

    if (error) {
        console.log('FAILED:', error);
        return;
    }

    if (data.length === 0) {
        console.log('QUERY SUCCESSFUL, BUT NO RECORDS VISIBLE');
    } else {
        console.log('SUCCESS');
    }

    console.log(`Records retrieved: ${data.length}`);
    console.table(data.slice(0, 3));
}

async function main() {
    await testService('DISTRICTS', getDistricts);
    await testService('CITIZENS', getCitizens);
    await testService('EMPLOYEES', getEmployees);
    await testService('IOT DEVICES', getIotDevices);
    await testService('MAINTENANCE TASKS', getMaintenanceTasks);
    await testService('SERVICE REQUESTS', getServiceRequests);
}

main();