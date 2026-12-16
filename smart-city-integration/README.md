# Smart City – Database Connection

This folder contains my JavaScript code for connecting our application to the Supabase database.

I organized it so the frontend developer can use ready-made functions instead of writing database requests on every page.

## Folder structure

```text
integration/
├── config/
│   └── supabaseClient.js
├── services/
│   ├── citizenService.js
│   ├── districtService.js
│   ├── employeeService.js
│   ├── iotDeviceService.js
│   ├── maintenanceService.js
│   └── serviceRequestService.js
├── examples/
│   ├── connectionTest.js
│   ├── usageExample.js
│   ├── citizenTest.js
│   └── integrationTest.js
├── package.json
├── package-lock.json
├── README.md
└── CONTRIBUTION.md
```

## 1. Install

Open a terminal in this folder and run:

```bash
npm install
```

The `package.json` file must contain `"type": "module"` so Node.js can use the `import` statements in these files.

## 2. Set up the database connection

Open `config/supabaseClient.js` and add the team's Supabase project URL and publishable key.

I keep the connection in one file so the application can use the same database connection from all service files.

```javascript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'YOUR_SUPABASE_PROJECT_URL';
const supabaseKey = 'YOUR_SUPABASE_PUBLISHABLE_KEY';

export const supabase = createClient(supabaseUrl, supabaseKey);
```

Do not use the service-role or secret key in frontend code or commit it to GitHub.

## 3. Use a database function

The frontend developer can import a function and use it instead of writing the same database request again.

For example:

```javascript
import { getDistricts } from './services/districtService.js';

const { data, error } = await getDistricts();

if (error) {
    console.error(error);
} else {
    console.table(data);
}
```

Change the import path if the frontend page is in a different folder.

Each function returns:

- `data` – the records returned by Supabase.
- `error` – an error message if the request fails; otherwise `null`.

## 4. Available functions

I separated the functions by table so the frontend developer can find the code needed for each part of the website.

| File | Functions |
|---|---|
| `districtService.js` | `getDistricts()`, `getDistrictById(id)` |
| `citizenService.js` | `getCitizens()`, `getCitizenById(id)` |
| `employeeService.js` | `getEmployees()`, `getEmployeesByDepartment(id)` |
| `iotDeviceService.js` | `getIotDevices()`, `getIotDevicesByDistrict(id)`, `getSensorReadings(deviceId, limit)` |
| `maintenanceService.js` | `getMaintenanceTasks()` |
| `serviceRequestService.js` | `getServiceRequests()`, `getServiceRequestById(id)`, `createServiceRequest(request)`, `updateServiceRequestStatus(id, status)`, `assignEmployeeToRequest(id, employeeId)` |

The functions use the existing database tables and foreign-key relationships to return related information where needed.

## 5. Run the examples

Run these commands from this folder:

```bash
node examples/connectionTest.js
node examples/usageExample.js
node examples/integrationTest.js
```

I added these examples to check the database connection and show how the service functions can be used.

## 6. Testing and database access

I tested the connection to our Supabase project. The district query returned four district records.

The other tested tables returned empty arrays. At the time of testing, Row Level Security (RLS) was enabled on those tables and no access policies had been created for them. The requests did not return errors, but the public API role could not see those records.

This does not mean the tables are empty. The team needs suitable RLS policies for the data that the application is allowed to show or change. Citizen and employee information should not be made public just to make the tests return records.

The service request create and update functions are implemented, but still need to be tested with the correct database permissions.
