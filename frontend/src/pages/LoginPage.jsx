import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
    Building2,
    Mail,
    Lock,
    ArrowRight,
    Eye,
    EyeOff,
    Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import SmartCityScene from '../components/SmartCityScene.jsx';

export default function LoginPage() {
    const { user, initializing, login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    if (initializing) {
        return (
            <div className="login-page">
                <SmartCityScene />
                <header className="login-brand">
                    <div className="brand">
                        <div className="brand-mark">
                            <Building2 size={20} />
                        </div>
                        <div>
                            <span className="brand-name">SmartCity</span>
                            <span className="brand-sub">Management System</span>
                        </div>
                    </div>
                </header>
                <main className="login-panel">
                    <div className="login-card login-card-loading">
                        <Loader2 size={22} className="spin" />
                        <span>Checking your session…</span>
                    </div>
                </main>
            </div>
        );
    }

    if (user) {
        return <Navigate to="/" replace />;
    }

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError('');
        setSubmitting(true);
        const result = await login(email, password);
        setSubmitting(false);
        if (result.error) {
            setFormError(result.error);
            return;
        }
        navigate('/', { replace: true });
    };

    return (
        <div className="login-page">
            <SmartCityScene />

            <header className="login-brand">
                <div className="brand">
                    <div className="brand-mark">
                        <Building2 size={20} />
                    </div>
                    <div>
                        <span className="brand-name">SmartCity</span>
                        <span className="brand-sub">Management System</span>
                    </div>
                </div>
            </header>

            <main className="login-panel">
                <div className="login-card">
                    <div className="login-card-head">
                        <h2>Sign in</h2>
                        <p>Use your SmartCity account to continue.</p>
                    </div>

                    {formError ? (
                        <div className="alert alert-error login-error" role="alert">
                            <div className="alert-content"><span>{formError}</span></div>
                        </div>
                    ) : null}

                    <form className="login-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="login-email">Email</label>
                            <div className="login-input-wrap">
                                <Mail size={16} />
                                <input
                                    id="login-email"
                                    className="input"
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    placeholder="name@smartcity.example"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    disabled={submitting}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="login-password">Password</label>
                            <div className="login-input-wrap">
                                <Lock size={16} />
                                <input
                                    id="login-password"
                                    className="input"
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    autoComplete="current-password"
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    disabled={submitting}
                                    required
                                />
                                <button
                                    type="button"
                                    className="login-password-toggle"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary login-submit"
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Loader2 size={16} className="spin" /> Signing in…
                                </>
                            ) : (
                                <>
                                    Sign in <ArrowRight size={16} />
                                </>
                            )}
                        </button>
                    </form>

                    <p className="login-footnote">
                        <strong>Secure authentication.</strong> Accounts and roles are managed in
                        Supabase Auth. Contact your city administrator if you need access.
                    </p>
                </div>
            </main>
        </div>
    );
}
