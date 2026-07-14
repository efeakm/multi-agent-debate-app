import { useState, useEffect } from 'react';
import { WS_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';

export interface PersonaState {
    id: string;
    label: string;
    status: 'queued' | 'running' | 'done';
    argument: string | null;
}

export interface DebateState {
    debateId: string;
    question: string;
    personas: PersonaState[];
    verdict: string | null;
}

export function useDebate(debateId: string) {
    const [debate, setDebate] = useState<DebateState | null>(null);
    const [notFound, setNotFound] = useState(false);
    const { token } = useAuth();

    useEffect(() => {
        const ws = new WebSocket(`${WS_BASE_URL}/ws/debates/${debateId}?token=${token}`);

        ws.onmessage = (event) => {
            const msg = JSON.parse(event.data);

            if (msg.event === 'not_found') {
                setNotFound(true);
            } else if (msg.event === 'snapshot') {
                setDebate({ ...msg, debateId: msg.debate_id });
            } else if (msg.event === 'running') {
                setDebate(prev => prev && {
                    ...prev,
                    personas: prev.personas.map(p => p.id === msg.persona_id ? { ...p, status: 'running' } : p),
                });
            } else if (msg.event === 'token') {
                setDebate(prev => prev && {
                    ...prev,
                    personas: prev.personas.map(p => p.id === msg.persona_id ? { ...p, argument: (p.argument ?? '') + msg.delta } : p),
                });
            } else if (msg.event === 'done') {
                setDebate(prev => prev && {
                    ...prev,
                    personas: prev.personas.map(p => p.id === msg.persona_id ? { ...p, status: 'done', argument: msg.argument } : p),
                });
            } else if (msg.event === 'verdict') {
                setDebate(prev => prev && { ...prev, verdict: msg.verdict });
            }
        }

        return () => {
            ws.close();
        }
    }, [debateId, token]);

    return { debate, notFound };
}