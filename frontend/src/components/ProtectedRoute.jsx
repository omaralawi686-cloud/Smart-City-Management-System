import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LoadingState } from './States.jsx';

export default function ProtectedRoute({ roles, children }) {
    const { user, initializing } = useAuth();

    if (initializing) {
        return (
            <div className="auth-loading">
                <LoadingState message="Checking your session…" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (roles && !roles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
}
