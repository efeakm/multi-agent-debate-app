import type { DebateSummary } from '../hooks/useDebateList';

interface SidebarProps {
    debates: DebateSummary[] | null;
    loading: boolean;
    activeDebateId: string | null;
    email: string | null;
    onSelectDebate: (debateId: string) => void;
    onNewDebate: () => void;
    onLogout: () => void;
}

function relativeTime(iso: string): string {
    const diffMs = Date.now() - new Date(iso).getTime();
    const min = Math.floor(diffMs / 60000);
    if (min < 1) return 'just now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d ago`;
    return new Date(iso).toLocaleDateString();
}

function StatusDot({ status }: { status: DebateSummary['status'] }) {
    if (status === 'running') {
        return <span className="w-1.5 h-1.5 rounded-full bg-ink animate-pulse flex-shrink-0" />;
    }
    if (status === 'failed') {
        return <span className="w-1.5 h-1.5 rounded-full bg-danger flex-shrink-0" />;
    }
    return <span className="w-1.5 h-1.5 rounded-full bg-ink-faint flex-shrink-0" />;
}

export function Sidebar({ debates, loading, activeDebateId, email, onSelectDebate, onNewDebate, onLogout }: SidebarProps) {
    return (
        <div className="w-[264px] flex-shrink-0 h-screen sticky top-0 bg-surface-alt border-r border-border flex flex-col p-4 gap-3.5">
            <div
                onClick={onNewDebate}
                className="flex items-center gap-2.5 px-1 cursor-pointer"
            >
                <div className="flex gap-[3px]">
                    <span className="w-[9px] h-[9px] rounded-full bg-proponent block" />
                    <span className="w-[9px] h-[9px] rounded-full bg-skeptic block" />
                    <span className="w-[9px] h-[9px] rounded-full bg-pragmatist block" />
                </div>
                <span className="font-display font-bold text-lg">Crossfire</span>
            </div>

            <button
                onClick={onNewDebate}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-dashed border-border-strong text-ink-muted font-semibold text-sm hover:bg-surface-sunken transition-colors"
            >
                + New debate
            </button>

            <span className="font-mono text-xs uppercase tracking-wide text-ink-faint px-1">Recent</span>

            <div className="flex-1 overflow-y-auto flex flex-col gap-1 -mx-1.5 px-1.5">
                {loading && !debates && (
                    <p className="text-sm text-ink-faint px-1.5">Loading...</p>
                )}
                {!loading && debates && debates.length === 0 && (
                    <p className="text-sm text-ink-faint px-1.5 leading-relaxed">Your debates will show up here.</p>
                )}
                {debates?.map((d) => {
                    const selected = d.debate_id === activeDebateId;
                    return (
                        <button
                            key={d.debate_id}
                            onClick={() => onSelectDebate(d.debate_id)}
                            title={d.question}
                            className={`flex flex-col gap-1 px-2.5 py-2 rounded-lg text-left border-l-2 transition-colors hover:bg-surface-sunken ${
                                selected ? 'bg-surface-sunken border-ink-muted' : 'border-transparent'
                            }`}
                        >
                            <div className="flex items-center gap-1.5">
                                <StatusDot status={d.status} />
                                <span className="font-mono text-[10px] font-semibold text-ink-faint tracking-wide">
                                    {relativeTime(d.created_at)}
                                </span>
                            </div>
                            <span className="text-[12.5px] leading-snug text-ink line-clamp-2">
                                {d.question}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
                <span className="font-mono text-xs text-ink-faint truncate max-w-[140px]" title={email ?? undefined}>
                    {email}
                </span>
                <button
                    onClick={onLogout}
                    className="text-sm text-ink-faint underline hover:text-ink transition-colors flex-shrink-0"
                >
                    Log out
                </button>
            </div>
        </div>
    );
}

export default Sidebar;
