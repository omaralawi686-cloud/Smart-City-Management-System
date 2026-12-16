# My Contribution – Database Connection and Integration

**Student:** Nikita Mavrodiy  
**Student ID:** 22311523  
**Role:** Supabase database connection and JavaScript integration

## What I did and why

I connected our JavaScript application to the Supabase database using the Supabase JavaScript library. This allows the application to communicate with our database.

I created a separate file for the database connection so all service files can use the same connection instead of setting it up again.

I created separate JavaScript service files for districts, citizens, employees, IoT devices, maintenance tasks and service requests. I organized them by table so the code is easier to find and maintain.

I added reusable functions to get records, find records by ID and filter records. This means the frontend developer can call a function when a page needs database information, instead of writing a new database request each time.

I also used the existing foreign-key relationships to get related information, such as district, department, device and employee details where needed.

For service requests, I added functions to create a request, update its status and assign an employee.

I made the functions return results in the same `{ data, error }` format. This gives the frontend developer one consistent way to check whether a request worked or returned an error.

I added example files to show how to call the functions and test the connection. I also wrote the README with installation and usage instructions so the frontend developer can connect the functions to the website.

## Testing

I tested the connection to our actual Supabase project. The district query worked and returned four district records.

I also tested queries for the other tables. They did not return errors, but returned empty arrays because Row Level Security (RLS) was enabled and no access policies had been created for those tables at the time of testing. This means the public API role could not see the records; it does not mean the tables contain no data.

The service request create and update functions are implemented, but still need to be tested with the correct database permissions.

## Text for the project report

**Student: Nikita Mavrodiy (22311523) – Database Connection and Integration**

Nikita connected the JavaScript application to the Supabase database using the Supabase JavaScript library. He created reusable functions for working with districts, citizens, employees, IoT devices, sensor readings, maintenance tasks and service requests. He organized these functions into separate files so the frontend developer could use them without writing database requests for every page. He also added usage examples, tested the database connection and wrote instructions explaining how to use the functions.

## Screenshots to include

- Successful connection test showing the four districts.
- District list retrieved using `getDistricts()`.
- One district retrieved using `getDistrictById()`.
- The frontend using one or more integration functions, once the frontend is connected.

Only include screenshots of tests that were actually completed. Update this document if more operations are tested later.
