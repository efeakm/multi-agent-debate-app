import type { PersonaState } from '../hooks/useDebate';
import Markdown from './Markdown';

interface VerdictCardProps {
    personas: PersonaState[];
    verdict: string | null;
    onNewDebate: () => void;
}


export function VerdictCard({ personas, verdict, onNewDebate }: VerdictCardProps) {
    const allDone = personas.every(p => p.status === 'done');


    return (
        <div className="rounded-2xl p-[2px] bg-gradient-to-r from-proponent via-skeptic to-pragmatist">
        <div className="bg-surface rounded-[14px] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xs uppercase tracking-wide text-ink-faint">Verdict</span>
                {verdict && (
                    <span className="ml-auto text-xs font-mono text-ink-faint">
                        {verdict.trim().split(/\s+/).length} words
                    </span>
                )}
            </div>
            {!allDone && <p className="text-sm italic text-ink-faint">Waiting on all three arguments before synthesizing a verdict…</p>}
            {allDone && !verdict && <p className="text-sm italic text-ink-muted animate-pulse">Synthesizing verdict…</p>}
            {verdict && (
            <>
                <div className="text-base leading-relaxed"><Markdown>{verdict}</Markdown></div>
                <button onClick={onNewDebate} className="self-start px-5 py-2.5 rounded-lg bg-ink text-bg font-semibold text-sm">
                Ask another question
                </button>
            </>
            )}
        </div>
        </div>
    )
}

export default VerdictCard;