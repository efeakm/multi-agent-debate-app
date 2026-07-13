import type { DebateState } from '../hooks/useDebate';
import PersonaCard from './PersonaCard';
import VerdictCard from './VerdictCard';

interface DebateDetailProps {
    debate: DebateState;
    onNewDebate: () => void;
}

export function DebateDetail({ debate, onNewDebate }: DebateDetailProps) {
    return (
        <div className="max-w-5xl mx-auto px-8 py-16 flex flex-col gap-8">
            <h2 className="font-display text-2xl font-bold">{debate.question}</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {debate.personas.map(p => <PersonaCard key={p.id} persona={p} />)}
            </div>

            <VerdictCard personas={debate.personas} verdict={debate.verdict} onNewDebate={onNewDebate} />
        </div>
    )
}

export default DebateDetail;
