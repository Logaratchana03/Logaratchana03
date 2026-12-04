import { BrainCircuit, Search, Scale, ShieldCheck, DraftingCompass, FileText, Radar } from 'lucide-react';
import type { AgentTrace } from '@/lib/types';

const AGENT_META = [
  { key: 'Product Analyzer', icon: BrainCircuit, blurb: 'Understands the feature and data flows' },
  { key: 'Regulatory Research', icon: Search, blurb: 'Retrieves statutory provisions' },
  { key: 'Legal Conflict', icon: Scale, blurb: 'Detects cross-jurisdiction conflicts' },
  { key: 'Evidence Verification', icon: ShieldCheck, blurb: 'Fingerprints and verifies every citation' },
  { key: 'Compliance Architect', icon: DraftingCompass, blurb: 'Designs technical remediations' },
  { key: 'Policy Generator', icon: FileText, blurb: 'Drafts compliance policies' },
  { key: 'Regulatory Monitoring', icon: Radar, blurb: 'Watches for regulatory change' },
];

interface Props {
  traces: AgentTrace[];
}

export function AgentWorkflow({ traces }: Props) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-7">
      {AGENT_META.map((meta, idx) => {
        const trace = traces[idx];
        const status = trace?.status ?? 'pending';
        const Icon = meta.icon;
        return (
          <div
            key={meta.key}
            className={`relative rounded-lg border p-3 transition-all duration-300 ${
              status === 'done'
                ? 'border-emerald-500/40 bg-emerald-500/5'
                : status === 'running'
                ? 'border-lex-500 bg-lex-500/10 animate-lex-pulse'
                : 'border-slate-800 bg-ink-900/60'
            }`}
          >
            <div className="flex items-center gap-2">
              <Icon size={16} className={status === 'done' ? 'text-emerald-400' : status === 'running' ? 'text-lex-400' : 'text-slate-600'} />
              <span className="text-[11px] font-semibold text-slate-200">Agent {idx + 1}</span>
            </div>
            <p className="mt-1 text-xs font-medium text-slate-100">{meta.key}</p>
            <p className="mt-0.5 text-[10px] leading-snug text-slate-500">{meta.blurb}</p>
            {status === 'running' && (
              <span className="absolute right-2 top-2 h-2 w-2 animate-lex-pulse rounded-full bg-lex-400" />
            )}
            {status === 'done' && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400" />
            )}
            {trace?.summary && status === 'done' && (
              <p className="mt-1.5 border-t border-slate-800 pt-1.5 text-[10px] text-slate-400">{trace.summary}</p>
            )}
            {idx < AGENT_META.length - 1 && (
              <div className="absolute -right-2 top-1/2 hidden h-px w-4 bg-slate-700 xl:block" />
            )}
          </div>
        );
      })}
    </div>
  );
}
