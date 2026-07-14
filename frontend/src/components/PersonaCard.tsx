import type { PersonaState } from '../hooks/useDebate';
import Markdown from './Markdown';

const PERSONA_META: Record<string, {
  tagline: string
  icon: string
  bar: string
  iconBg: string
  iconText: string
  dot: string
}> = {
  proponent: { tagline: 'argues for it', icon: '+', bar: 'bg-proponent', iconBg: 'bg-proponent-soft', iconText: 'text-proponent', dot: 'bg-proponent' },
  skeptic: { tagline: 'pokes holes in it', icon: '−', bar: 'bg-skeptic', iconBg: 'bg-skeptic-soft', iconText: 'text-skeptic', dot: 'bg-skeptic' },
  pragmatist: { tagline: 'finds the middle', icon: '≈', bar: 'bg-pragmatist', iconBg: 'bg-pragmatist-soft', iconText: 'text-pragmatist', dot: 'bg-pragmatist' },
}

const STATUS_LABEL: Record<PersonaState['status'], string> = {
  queued: 'Queued',
  running: 'Thinking…',
  done: 'Done',
}

interface PersonaCardProps { persona: PersonaState }

export function PersonaCard({persona}: PersonaCardProps) {
    const meta = PERSONA_META[persona.id];

    return (
        <div className="relative bg-surface border border-border rounded-2xl p-5 flex flex-col gap-3.5 overflow-hidden">
            <div className={`absolute top-0 left-0 right-0 h-[3px] ${meta.bar}`}/>
            <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-display font-bold ${meta.iconBg} ${meta.iconText}`}>
                    {meta.icon}
                </div>
                <div>
                    <h3 className="font-display font-bold text-lg">{persona.label}</h3>
                    <p className="text-sm text-ink-faint">{meta.tagline}</p>
                </div>
            </div>

            <div className="flex items-center">
                <span className={`w-1.5 h-1.5 rounded-full ${persona.status !== 'queued' ? meta.dot : 'bg-ink-faint'} mr-1`}></span>
                <span className="font-mono text-xs uppercase text-ink-muted">{STATUS_LABEL[persona.status]}</span>
                {persona.status === 'done' && (
                    <span className="ml-auto text-xs font-mono text-ink-faint">
                        {persona.argument!.trim().split(/\s+/).length} words
                    </span>
                )}
            </div>

            {persona.status === 'queued' && <p className="text-sm italic text-ink-faint">Waiting…</p>}
            {persona.status === 'running' && (
                persona.argument
                    ? <div className="text-sm leading-relaxed"><Markdown>{persona.argument}</Markdown><span className="animate-pulse">▋</span></div>
                    : <p className="text-sm italic text-ink-muted animate-pulse">Thinking…</p>
            )}
            {persona.status === 'done' && <div className="text-sm leading-relaxed"><Markdown>{persona.argument!}</Markdown></div>}
        </div>
    )
}


export default PersonaCard;