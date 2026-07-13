import { useCallback, useEffect, useState } from 'react';
import { API_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';

export interface DebateSummary {
    debate_id: string;
    question: string;
    status: 'running' | 'done' | 'failed';
    verdict: string | null;
    created_at: string;
}

export function useDebateList() {
    const [debates, setDebates] = useState<DebateSummary[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const { token } = useAuth();

    const refresh = useCallback(() => {
        if (!token) return;

        fetch(`${API_BASE_URL}/debates`, {
            headers: { 'Authorization': `Bearer ${token}` },
        })
            .then((response) => {
                if (!response.ok) throw new Error('Failed to load debates');
                return response.json();
            })
            .then((data) => {
                setDebates(data);
                setError(false);
            })
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, [token]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    return { debates, loading, error, refresh };
}
