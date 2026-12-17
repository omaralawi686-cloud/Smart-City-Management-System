export {
    getDistricts,
    getDistrictById
} from './districtService.js';

export {
    getDepartments,
    getDepartmentById
} from './departmentService.js';

export {
    getCitizens,
    getCitizenById,
    getCitizensByDistrict,
    createCitizen,
    updateCitizen
} from './citizenService.js';

export {
    getEmployees,
    getEmployeeById,
    getEmployeesByDepartment
} from './employeeService.js';

export {
    REQUEST_FIELDS,
    VALID_REQUEST_STATUSES,
    VALID_PRIORITIES,
    getServiceRequests,
    getServiceRequestById,
    getServiceRequestsByStatus,
    getServiceRequestsByPriority,
    getServiceRequestsByCitizen,
    getServiceRequestsByDepartment,
    getServiceRequestsByDistrict,
    createServiceRequest,
    updateServiceRequestStatus,
    assignEmployeeToRequest,
    updateServiceRequest
} from './serviceRequestService.js';

export {
    getIotDevices,
    getIotDeviceById,
    getIotDevicesByDistrict,
    getIotDevicesByType,
    createIotDevice,
    updateIotDevice,
    updateIotDeviceStatus,
    deleteIotDevice,
    getSensorReadings,
    createSensorReading,
    getAverageSensorReading
} from './iotDeviceService.js';

export {
    getMaintenanceTasks,
    getMaintenanceTasksByEmployee,
    getMaintenanceTasksByDevice,
    createMaintenanceTask,
    updateMaintenanceTask,
    setMaintenanceTaskCompletion,
    deleteMaintenanceTask,
    getDistrictMaintenanceCost
} from './maintenanceService.js';

export { getAuditLogs } from './auditService.js';
export { getUsers, getRoles } from './userService.js';
