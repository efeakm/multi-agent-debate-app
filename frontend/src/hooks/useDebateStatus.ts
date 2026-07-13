import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';
import type { DebateState } from './useDebate';

export type DebateStatusPhase = 'loading' | 'finished' | 'live' | 'not_found' | 'error';

// Relies on the caller remounting this hook (e.g. a `key={debateId}` on the
// component tree) when `debateId` changes, rather than resetting state here.
export function useDebateStatus(debateId: string) {
    const [phase, setPhase] = useState<DebateStatusPhase>('loading');
    const [debate, setDebate] = useState<DebateState | null>(null);
    const { token } = useAuth();

    useEffect(() => {
        let cancelled = false;

        fetch(`${API_BASE_URL}/debates/${debateId}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        })
            .then(async (response) => {
                if (cancelled) return;

                if (response.status === 404) {
                    setPhase('not_found');
                    return;
                }
                if (!response.ok) {
                    setPhase('error');
                    return;
                }

                const data = await response.json();
                if (cancelled) return;

                setDebate({ ...data, debateId: data.debate_id });
                setPhase(data.verdict === null ? 'live' : 'finished');
            })
            .catch(() => {
                if (!cancelled) setPhase('error');
            });

        return () => {
            cancelled = true;
        };
    }, [debateId, token]);

    return { phase, debate };
}
