import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { ROLE_LABELS } from '../lib/constants.js';

const NAV_ITEMS = [
    {
        path: '/',
        label: 'Dashboard',
        citizenLabel: null,
        roles: ['admin', 'employee', 'technical_staff', 'citizen']
    },
    {
        path: '/requests',
        label: 'Service Requests',
        citizenLabel: 'My Requests',
        roles: ['admin', 'employee', 'citizen']
    },
    {
        path: '/devices',
        label: 'IoT Devices',
        citizenLabel: null,
        roles: ['admin', 'employee', 'technical_staff']
    },
    {
        path: '/maintenance',
        label: 'Maintenance',
        citizenLabel: null,
        roles: ['admin', 'employee', 'technical_staff']
    },
    {
        path: '/districts',
        label: 'Districts',
        citizenLabel: null,
        roles: ['admin', 'employee', 'technical_staff', 'citizen']
    },
    {
        path: '/citizens',
        label: 'Citizens',
        citizenLabel: null,
        roles: ['admin', 'employee']
    },
    {
        path: '/employees',
        label: 'Employees',
        citizenLabel: null,
        roles: ['admin', 'employee']
    },
    {
        path: '/departments',
        label: 'Departments',
        citizenLabel: null,
        roles: ['admin', 'employee']
    },
    {
        path: '/audit',
        label: 'Audit Log',
        citizenLabel: null,
        roles: ['admin']
    }
];

function initials(name) {
    if (!name) return '?';
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');
}

export default function Layout() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();
    const [navOpen, setNavOpen] = useState(false);

    useEffect(() => {
        setNavOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!navOpen) return undefined;
        const handleKey = (event) => {
            if (event.key === 'Escape') setNavOpen(false);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [navOpen]);

    const items = NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="app-shell">
            <div className="shell-frame">
                <header className="topbar">
                    <button
                        type="button"
                        className="icon-btn mobile-menu-btn"
                        onClick={() => setNavOpen((open) => !open)}
                        aria-label={navOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={navOpen}
                    >
                        {navOpen ? <X size={19} /> : <Menu size={19} />}
                    </button>

                    <Link to="/" className="brand" aria-label="SmartCity dashboard">
                        <span className="brand-mark">
                            <Building2 size={18} />
                        </span>
                        <span>
                            <span className="brand-name">SmartCity</span>
                            <span className="brand-sub">Management System</span>
                        </span>
                    </Link>

                    <nav className={`topnav ${navOpen ? 'open' : ''}`} aria-label="Main navigation">
                        {items.map((item) => {
                            const label = user?.role === 'citizen' && item.citizenLabel
                                ? item.citizenLabel
                                : item.label;
                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end={item.path === '/'}
                                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                                >
                                    {label}
                                </NavLink>
                            );
                        })}
                    </nav>

                    <div className="topbar-actions">
                        <div className="user-chip" title={`${user?.name} · ${ROLE_LABELS[user?.role]}`}>
                            <span className="avatar">{initials(user?.name)}</span>
                            <span className="user-meta">
                                <strong>{user?.name}</strong>
                                <span>{ROLE_LABELS[user?.role]}</span>
                            </span>
                        </div>
                        <button
                            type="button"
                            className="icon-btn theme-toggle"
                            onClick={toggleTheme}
                            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                        >
                            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                        </button>
                        <button
                            type="button"
                            className="icon-btn topbar-signout"
                            onClick={handleLogout}
                            aria-label="Sign out"
                            title="Sign out"
                        >
                            <LogOut size={17} />
                        </button>
                    </div>
                </header>

                <main className="content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
