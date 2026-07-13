import React, { useState } from 'react';
import { API_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';

interface DebateFormProps {
    onDebateCreated: (debateId: string, question: string) => void;
}

const DebateForm: React.FC<DebateFormProps> = ({ onDebateCreated }) => {

    const [question, setQuestion] = useState<string>('');
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const { token } = useAuth();

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        try {
            event.preventDefault();

            if (!question.trim()) {
                setError('Question cannot be empty.');
                return;
            }

            setSubmitting(true);
            setError(null);

            const response = await fetch(`${API_BASE_URL}/debates`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({question}),
            });

            if (!response.ok) {
                setError('Failed to create debate. Please try again.');
                return;
            }

            const data = await response.json();
            onDebateCreated(data.debate_id, question);

        } catch (err) {
            setError('An unexpected error occurred. Please try again.');
        } finally {
            setSubmitting(false);
        }
    }
    return (
        <div className="max-w-3xl mx-auto px-8 py-24 flex flex-col gap-6">
            <span className="font-mono text-xs font-semibold tracking-wider uppercase text-ink-faint">
                Create a new debate
            </span>

            <h1 className="font-display text-4xl font-bold leading-tight">
                What should three AIs argue about?
            </h1>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g. Should remote work be the default for tech comps?"
                    className="w-full min-h-36 p-4 border border-border rounded-2xl bg-surface text-ink text-base outline-none focus:border-border-strong"
                />

                {error && <span className="text-red-500 text-sm">{error}</span>}

                <button
                    type="submit"
                    disabled={submitting || !question.trim()}
                    className="px-7 py-3.5 rounded-xl bg-ink text-bg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {submitting ? 'Starting...' : 'Start the debate →'}
                </button>
            </form>
        </div>
    )
}

export default DebateForm;