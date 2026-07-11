import { useDebate } from '../hooks/useDebate';
import PersonaCard from './PersonaCard';
import VerdictCard from './VerdictCard';

interface DebateViewProps {
    debateId: string;
    onNewDebate: () => void;
}

export function DebateView({ debateId, onNewDebate }: DebateViewProps) {
    const { debate, notFound } = useDebate(debateId);

    if (notFound) {
        return (
            <div className="p-8 flex flex-col gap-4 items-start">
                <p className="text-ink-faint">This debate could not be found. It may have expired.</p>
                <button onClick={onNewDebate} className="px-5 py-2.5 rounded-lg bg-ink text-bg font-semibold text-sm">
                    Ask another question
                </button>
            </div>
        );
    }

    if (!debate) {
        return <p className="p-8 text-ink-faint">Loading debate...</p>;
    }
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

export default DebateView;