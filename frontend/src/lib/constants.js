export const ROLE_LABELS = {
    admin: 'Administrator',
    employee: 'Employee',
    technical_staff: 'Technical Staff',
    citizen: 'Citizen'
};

export const REQUEST_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'];

export const STATUS_META = {
    OPEN: { label: 'Open', className: 'status-open', color: '#bf9d65' },
    IN_PROGRESS: { label: 'In Progress', className: 'status-progress', color: '#1d4bc8' },
    RESOLVED: { label: 'Resolved', className: 'status-resolved', color: '#2f9e6b' },
    REJECTED: { label: 'Rejected', className: 'status-rejected', color: '#bd5539' }
};

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const PRIORITY_META = {
    LOW: { label: 'Low', className: 'priority-low', color: '#9aa3b2' },
    MEDIUM: { label: 'Medium', className: 'priority-medium', color: '#6696d2' },
    HIGH: { label: 'High', className: 'priority-high', color: '#c48a3f' },
    URGENT: { label: 'Urgent', className: 'priority-urgent', color: '#bd5539' }
};

export const DEVICE_TYPES = ['TRAFFIC', 'AIR_QUALITY', 'STREET_LIGHT', 'WASTE_BIN', 'WATER'];

export const DEVICE_TYPE_META = {
    TRAFFIC: { label: 'Traffic Sensor', unit: 'veh/min', color: '#1d4bc8' },
    AIR_QUALITY: { label: 'Air Quality', unit: 'AQI', color: '#2f9e6b' },
    STREET_LIGHT: { label: 'Street Light', unit: 'on/off', color: '#bf9d65' },
    WASTE_BIN: { label: 'Waste Bin', unit: '%fill', color: '#bd5539' },
    WATER: { label: 'Water Sensor', unit: 'bar', color: '#6696d2' }
};

export const DEVICE_STATUSES = ['ACTIVE', 'INACTIVE', 'FAULTY'];

export const DEVICE_STATUS_META = {
    ACTIVE: { label: 'Active', className: 'device-active' },
    INACTIVE: { label: 'Inactive', className: 'device-inactive' },
    FAULTY: { label: 'Faulty', className: 'device-faulty' }
};

export const REQUEST_CATEGORIES = [
    'Street Light',
    'Waste',
    'Traffic',
    'Road',
    'Wi-Fi',
    'Parking',
    'Water',
    'Air',
    'Other'
];
