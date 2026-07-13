import { useDebate } from '../hooks/useDebate';
import { useDebateStatus } from '../hooks/useDebateStatus';
import DebateDetail from './DebateDetail';

interface DebateViewProps {
    debateId: string;
    onNewDebate: () => void;
}

function NotFoundBlock({ message, onNewDebate }: { message: string; onNewDebate: () => void }) {
    return (
        <div className="p-8 flex flex-col gap-4 items-start">
            <p className="text-ink-faint">{message}</p>
            <button onClick={onNewDebate} className="px-5 py-2.5 rounded-lg bg-ink text-bg font-semibold text-sm">
                Ask another question
            </button>
        </div>
    );
}

function LiveDebateView({ debateId, onNewDebate }: DebateViewProps) {
    const { debate, notFound } = useDebate(debateId);

    if (notFound) {
        return <NotFoundBlock message="This debate could not be found. It may have expired." onNewDebate={onNewDebate} />;
    }

    if (!debate) {
        return <p className="p-8 text-ink-faint">Connecting...</p>;
    }

    return <DebateDetail debate={debate} onNewDebate={onNewDebate} />;
}

export function DebateView({ debateId, onNewDebate }: DebateViewProps) {
    const { phase, debate } = useDebateStatus(debateId);

    if (phase === 'loading') {
        return <p className="p-8 text-ink-faint">Loading debate...</p>;
    }

    if (phase === 'not_found') {
        return <NotFoundBlock message="This debate could not be found. It may have expired." onNewDebate={onNewDebate} />;
    }

    if (phase === 'error') {
        return <NotFoundBlock message="Something went wrong loading this debate." onNewDebate={onNewDebate} />;
    }

    if (phase === 'finished') {
        return <DebateDetail debate={debate!} onNewDebate={onNewDebate} />;
    }

    return <LiveDebateView debateId={debateId} onNewDebate={onNewDebate} />;
}

export default DebateView;
