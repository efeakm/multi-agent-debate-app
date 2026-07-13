import React, { useState } from 'react';
import { API_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';

interface SignupFormProps {
    onSwitchToLogin: () => void;
}

const SignupForm: React.FC<SignupFormProps> = ({ onSwitchToLogin }) => {
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const { login } = useAuth();

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!email.trim() || !password.trim()) {
            setError('Email and password are required.');
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const response = await fetch(`${API_BASE_URL}/auth/signup`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });
            
            if (!response.ok) {
                if (response.status === 400) {
                    setError('Email already exists. Please log in.');
                } else {
                    setError('Failed to sign up. Please try again.');
                }
                return;
            }

            const data = await response.json();
            login(data.access_token, email);
            
        } catch (error) {
            setError('Failed to sign up. Please try again.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="max-w-md mx-auto px-8 py-24 flex flex-col gap-6">
            <h1 className="font-display text-4xl font-bold leading-tight">
                Sign up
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
                    {submitting ? 'Signing up...' : 'Sign up'}
                </button>
            </form>

            <button onClick={onSwitchToLogin} className="text-sm text-ink-faint underline self-start">
                Already have an account? Log in
            </button>
        </div>
    )
}

export default SignupForm;