import { useState, useEffect } from 'react';
import { API_BASE_URL, WS_BASE_URL } from '../config';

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

    useEffect(() => {
        let cancelled = false;

        fetch(`${API_BASE_URL}/debates/${debateId}`)
            .then(response => response.json())
            .then(data => {
                if (!cancelled) {
                    data.debateId = data.debate_id;
                    setDebate(data);
                }
            })
        const ws = new WebSocket(`${WS_BASE_URL}/ws/debates/${debateId}`);

        ws.onmessage = (event) => {
            const msg = JSON.parse(event.data);
            if (msg.event === 'running') {
                setDebate(prev => prev && {
                    ...prev,
                    personas: prev.personas.map(p => p.id === msg.persona_id ? {...p, status: 'running'} : p),
                })
            } else if (msg.event === 'done') {
                setDebate(prev => prev && {
                    ...prev,
                    personas: prev.personas.map(p => p.id === msg.persona_id ? {...p, status: 'done', argument: msg.argument} : p),
                })
            } else if (msg.event === 'verdict') {
                setDebate(prev => prev && {
                    ...prev,
                    verdict: msg.verdict,   
                })
            }
        }

        return () => {
            cancelled = true;
            ws.close();
        }
    }, [debateId]);

    return debate;
}