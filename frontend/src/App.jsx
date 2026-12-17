import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ServiceRequestsPage from './pages/ServiceRequestsPage.jsx';
import IotDevicesPage from './pages/IotDevicesPage.jsx';
import MaintenancePage from './pages/MaintenancePage.jsx';
import DistrictsPage from './pages/DistrictsPage.jsx';
import CitizensPage from './pages/CitizensPage.jsx';
import EmployeesPage from './pages/EmployeesPage.jsx';
import DepartmentsPage from './pages/DepartmentsPage.jsx';
import AuditLogPage from './pages/AuditLogPage.jsx';

const ROUTE_TITLES = {
    '/': 'Dashboard',
    '/login': 'Sign In',
    '/requests': 'Service Requests',
    '/devices': 'IoT Devices',
    '/maintenance': 'Maintenance',
    '/districts': 'Districts',
    '/citizens': 'Citizens',
    '/employees': 'Employees',
    '/departments': 'Departments',
    '/audit': 'Audit Log'
};

function RouteTitle() {
    const { pathname } = useLocation();

    useEffect(() => {
        const normalized = pathname.replace(/\/+$/, '') || '/';
        const pageTitle = ROUTE_TITLES[normalized];
        document.title = pageTitle ? `SmartCity / ${pageTitle}` : 'SmartCity / Management System';
    }, [pathname]);

    return null;
}

export default function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <BrowserRouter>
                    <RouteTitle />
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />

                        <Route
                            element={
                                <ProtectedRoute>
                                    <Layout />
                                </ProtectedRoute>
                            }
                        >
                            <Route path="/" element={<DashboardPage />} />
                            <Route
                                path="/requests"
                                element={
                                    <ProtectedRoute roles={['admin', 'employee', 'citizen']}>
                                        <ServiceRequestsPage />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/devices"
                                element={
                                    <ProtectedRoute roles={['admin', 'employee', 'technical_staff']}>
                                        <IotDevicesPage />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/maintenance"
                                element={
                                    <ProtectedRoute roles={['admin', 'employee', 'technical_staff']}>
                                        <MaintenancePage />
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="/districts" element={<DistrictsPage />} />
                            <Route
                                path="/citizens"
                                element={
                                    <ProtectedRoute roles={['admin', 'employee']}>
                                        <CitizensPage />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/employees"
                                element={
                                    <ProtectedRoute roles={['admin', 'employee']}>
                                        <EmployeesPage />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/departments"
                                element={
                                    <ProtectedRoute roles={['admin', 'employee']}>
                                        <DepartmentsPage />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/audit"
                                element={
                                    <ProtectedRoute roles={['admin']}>
                                        <AuditLogPage />
                                    </ProtectedRoute>
                                }
                            />
                        </Route>

                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </BrowserRouter>
            </AuthProvider>
        </ThemeProvider>
    );
}
