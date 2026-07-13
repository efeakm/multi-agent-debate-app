import React, { useState } from 'react';
import { API_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';

interface LoginFormProps {
    onSwitchToSignup: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSwitchToSignup }) => {

    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const { login } = useAuth();

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        // TODO: guard against empty email/password, same pattern as DebateForm's
        // `if (!question.trim())` check. Set `error` and `return` early if invalid.
        if (!email.trim() || !password.trim()) {
            setError('Email and password are required.');
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            // TODO: POST to `${API_BASE_URL}/auth/login` with JSON body { email, password }
            // (same fetch shape as DebateForm's handleSubmit)
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                if (response.status === 401){
                    setError('Invalid email or password.');
                } else {
                    setError('Failed to log in. Please try again.');
                }
                return;
            }

            const data = await response.json();
            login(data.access_token, email);

        } catch (err) {
            setError('An unexpected error occurred. Please try again.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="max-w-md mx-auto px-8 py-24 flex flex-col gap-6">
            <h1 className="font-display text-4xl font-bold leading-tight">
                Log in
            </h1>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="px-4 py-3 rounded-xl border border-ink-faint focus:border-ink focus:outline-none"
                />

                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="px-4 py-3 rounded-xl border border-ink-faint focus:border-ink focus:outline-none"
                />

                {error && <span className="text-red-500 text-sm">{error}</span>}

                <button
                    type="submit"
                    disabled={submitting}
                    className="px-7 py-3.5 rounded-xl bg-ink text-bg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {submitting ? 'Logging in...' : 'Log in'}
                </button>
            </form>

            <button onClick={onSwitchToSignup} className="text-sm text-ink-faint underline self-start">
                Don't have an account? Sign up
            </button>
        </div>
    )
}

export default LoginForm;
