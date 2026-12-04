import { DraftingCompass, FileText, BrainCircuit } from 'lucide-react';
import { getFramework } from '@/lib/corpus';
import type { AnalysisResult, ConflictRow } from '@/lib/types';
import { Badge, Card, riskTone, SectionTitle } from './ui';

export function ProductSummary({ result }: { result: AnalysisResult }) {
  const u = result.understanding;
  return (
    <Card className="p-5">
      <SectionTitle
        icon={<BrainCircuit size={18} />}
        title="Agent 1 — Product Understanding"
        subtitle={u.summary}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-800 bg-ink-900 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Data categories</p>
          <ul className="mt-1.5 space-y-0.5 text-xs text-slate-300">
            {u.dataCategories.map((d) => <li key={d}>• {d}</li>)}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-800 bg-ink-900 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Purposes</p>
          <ul className="mt-1.5 space-y-0.5 text-xs text-slate-300">
            {u.purposes.map((d) => <li key={d}>• {d}</li>)}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-800 bg-ink-900 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Signals</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {u.crossBorderFlows && <Badge tone="info">cross-border flows</Badge>}
            {u.sensitiveDataInvolved && <Badge tone="danger">special-category data</Badge>}
            {u.sectorFrameworks.map((f) => (
              <Badge key={f} tone="gold">{getFramework(f)?.short ?? f} triggered</Badge>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function SolutionsPanel({ result, conflicts }: { result: AnalysisResult; conflicts: ConflictRow[] }) {
  return (
    <Card className="p-5">
      <SectionTitle
        icon={<DraftingCompass size={18} />}
        title="Technical Solution Generator"
        subtitle="Agent 5 output — engineering measures that satisfy the strictest applicable statutory standard. No obligation is bypassed or weakened."
      />
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {result.solutions.map((s) => {
          const c = conflicts.find((x) => x.id === s.conflictId);
          return (
            <div key={s.conflictId} className="rounded-lg border border-slate-800 bg-ink-900 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-100">{s.title}</h4>
                {c && <Badge tone={riskTone(c.risk)}>{c.risk}</Badge>}
              </div>
              {c && (
                <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-500">
                  resolves {c.topic} · {getFramework(c.jurisdictionA)?.short} × {getFramework(c.jurisdictionB)?.short}
                </p>
              )}
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-300">
                {s.measures.map((m, i) => <li key={i} className="flex gap-1.5"><span className="text-lex-400">▸</span>{m}</li>)}
              </ul>
              <p className="mt-2.5 border-t border-slate-800 pt-2 text-[11px] text-slate-500">
                <span className="font-medium text-slate-400">Data flow:</span> {s.dataFlowNote}
              </p>
              <p className="mt-1.5 text-[11px] text-emerald-300/80">
                <span className="font-medium">Legality:</span> {s.legalityNote}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function PoliciesPanel({ result }: { result: AnalysisResult }) {
  return (
    <Card className="p-5">
      <SectionTitle
        icon={<FileText size={18} />}
        title="Generated Compliance Policies"
        subtitle="Agent 6 output — draft policies mapped to verified statutory sections."
      />
      <div className="mt-4 space-y-3">
        {result.policies.map((p) => (
          <details key={p.conflictId} className="rounded-lg border border-slate-800 bg-ink-900">
            <summary className="cursor-pointer px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:text-lex-300">
              {p.title}
            </summary>
            <div className="space-y-3 border-t border-slate-800 px-4 py-3">
              {p.sections.map((s) => (
                <div key={s.heading}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-lex-400">{s.heading}</p>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-300">{s.body}</p>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </Card>
  );
}
