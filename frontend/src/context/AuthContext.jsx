import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { getErrorMessage } from '../lib/errors.js';

const VALID_ROLES = ['admin', 'employee', 'technical_staff', 'citizen'];

const AuthContext = createContext(null);

async function loadProfile(authUser) {
    const { data: profile, error } = await supabase
        .from('users')
        .select(`
            user_id,
            username,
            email,
            is_active,
            role:roles!fk_users_role(role_name)
        `)
        .eq('auth_user_id', authUser.id)
        .maybeSingle();

    if (error) {
        return { user: null, error: `Unable to load your profile: ${getErrorMessage(error)}` };
    }
    if (!profile) {
        return {
            user: null,
            error: 'No application profile is linked to this account. Contact the database administrator.'
        };
    }
    if (!profile.is_active) {
        return { user: null, error: 'This account is inactive. Contact the database administrator.' };
    }

    const role = profile.role?.role_name;
    if (!VALID_ROLES.includes(role)) {
        return { user: null, error: `Unknown application role: ${role || 'none'}` };
    }

    let name = profile.username || authUser.email || 'User';
    let employeeId = null;
    let departmentId = null;
    let citizenId = null;
    let districtId = null;
    let subtitle = '';

    if (role === 'employee' || role === 'technical_staff') {
        const { data: employee, error: employeeError } = await supabase
            .from('employees')
            .select(`
                employee_id,
                full_name,
                job_title,
                department_id,
                department:departments!fk_emp_dept(name)
            `)
            .eq('user_id', profile.user_id)
            .maybeSingle();

        if (employeeError) {
            return { user: null, error: `Unable to load employee profile: ${getErrorMessage(employeeError)}` };
        }
        if (employee) {
            name = employee.full_name || name;
            employeeId = employee.employee_id;
            departmentId = employee.department_id;
            subtitle = [employee.job_title, employee.department?.name]
                .filter(Boolean)
                .join(' · ');
        }
    }

    if (role === 'citizen') {
        const { data: citizen, error: citizenError } = await supabase
            .from('citizens')
            .select(`
                citizen_id,
                full_name,
                district_id,
                district:districts!fk_citizens_district(name)
            `)
            .eq('user_id', profile.user_id)
            .maybeSingle();

        if (citizenError) {
            return { user: null, error: `Unable to load citizen profile: ${getErrorMessage(citizenError)}` };
        }
        if (citizen) {
            name = citizen.full_name || name;
            citizenId = citizen.citizen_id;
            districtId = citizen.district_id;
            subtitle = citizen.district?.name
                ? `Citizen · ${citizen.district.name} district`
                : 'Citizen';
        }
    }

    if (role === 'admin' && !subtitle) {
        subtitle = 'Full access to the management system';
    }

    return {
        user: {
            id: authUser.id,
            userId: profile.user_id,
            username: profile.username,
            email: profile.email || authUser.email,
            name,
            role,
            employeeId,
            departmentId,
            citizenId,
            districtId,
            subtitle
        },
        error: null
    };
}

function friendlyAuthError(error) {
    const message = getErrorMessage(error) || 'Sign in failed. Please try again.';
    if (/invalid login credentials/i.test(message)) return 'Invalid email or password.';
    if (/email not confirmed/i.test(message)) return 'This email address has not been confirmed yet.';
    if (/failed to fetch|network/i.test(message)) {
        return 'Could not reach the authentication server. Check your connection and try again.';
    }
    return message;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [initializing, setInitializing] = useState(true);

    useEffect(() => {
        let active = true;

        async function restoreSession() {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!active) return;
                if (!session?.user) {
                    setInitializing(false);
                    return;
                }
                const result = await loadProfile(session.user);
                if (!active) return;
                if (result.user) {
                    setUser(result.user);
                } else {
                    await supabase.auth.signOut();
                }
            } catch {
                if (active) setUser(null);
            } finally {
                if (active) setInitializing(false);
            }
        }

        restoreSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_OUT') {
                setUser(null);
            }
        });

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);

    const login = useCallback(async (email, password) => {
        const trimmedEmail = String(email || '').trim();
        if (!trimmedEmail || !password) {
            return { error: 'Email and password are required.' };
        }

        const { data, error } = await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password
        });
        if (error) {
            return { error: friendlyAuthError(error) };
        }

        const result = await loadProfile(data.user);
        if (result.error) {
            await supabase.auth.signOut();
            return { error: result.error };
        }

        setUser(result.user);
        return { error: null };
    }, []);

    const logout = useCallback(async () => {
        setUser(null);
        try {
            await supabase.auth.signOut();
        } catch {
            // Even if the network request fails, the local app session is cleared.
        }
    }, []);

    const value = useMemo(() => ({
        user,
        initializing,
        login,
        logout,
        hasRole: (...roles) => Boolean(user && roles.includes(user.role))
    }), [user, initializing, login, logout]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used inside an AuthProvider');
    }
    return context;
}
