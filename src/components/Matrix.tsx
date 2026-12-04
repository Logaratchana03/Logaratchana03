import { useState } from 'react';
import { ExternalLink, ShieldCheck, ShieldAlert, FileSearch } from 'lucide-react';
import { getFramework, getProvision } from '@/lib/corpus';
import type { AnalysisResult, ConflictRow } from '@/lib/types';
import { Badge, Card, riskTone, SectionTitle } from './ui';

const TYPE_TONE: Record<string, 'danger' | 'warning' | 'info' | 'success' | 'neutral'> = {
  direct: 'danger',
  indirect: 'warning',
  overlap: 'info',
  compatible: 'success',
  ambiguity: 'neutral',
};

export function ConflictMatrix({ result, onSelectConflict }: { result: AnalysisResult; onSelectConflict: (c: ConflictRow) => void }) {
  const [filter, setFilter] = useState<string>('all');
  const conflicts = filter === 'all' ? result.conflicts : result.conflicts.filter((c) => c.type === filter);

  return (
    <Card className="p-5">
      <SectionTitle
        icon={<FileSearch size={18} />}
        title="Regulatory Conflict Matrix"
        subtitle="Every row maps to exact retrieved statutory sections, fingerprinted and verified."
      />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['all', 'direct', 'indirect', 'overlap', 'compatible'].map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`rounded-full border px-2.5 py-1 text-[11px] capitalize transition-colors ${
              filter === t ? 'border-lex-500 bg-lex-500/15 text-lex-300' : 'border-slate-700 text-slate-400 hover:border-slate-600'
            }`}
          >
            {t} {t === 'all' ? `(${result.conflicts.length})` : `(${result.conflicts.filter((c) => c.type === t).length})`}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-500">
              <th className="pb-2 pr-3">Jurisdictions</th>
              <th className="pb-2 pr-3">Statutory sections</th>
              <th className="pb-2 pr-3">Type</th>
              <th className="pb-2 pr-3">Risk</th>
              <th className="pb-2 pr-3">Verified</th>
              <th className="pb-2"></th>
            </tr>
          </thead>
          <tbody>
            {conflicts.map((c) => {
              const fa = getFramework(c.jurisdictionA);
              const fb = getFramework(c.jurisdictionB);
              const pa = getProvision(c.provisionA);
              const pb = getProvision(c.provisionB);
              return (
                <tr key={c.id} className="border-b border-slate-800/60 align-top transition-colors hover:bg-ink-800/60">
                  <td className="py-3 pr-3">
                    <div className="font-medium text-slate-200">{fa?.short ?? c.jurisdictionA}</div>
                    <div className="text-slate-500">vs {fb?.short ?? c.jurisdictionB}</div>
                    <div className="mt-1 text-[10px] uppercase tracking-wide text-slate-500">{c.topic}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-mono text-[11px] text-lex-300">{pa?.section}</div>
                    <div className="text-slate-500">{pa?.title}</div>
                    <div className="mt-1 font-mono text-[11px] text-lex-300">{pb?.section}</div>
                    <div className="text-slate-500">{pb?.title}</div>
                  </td>
                  <td className="py-3 pr-3"><Badge tone={TYPE_TONE[c.type] ?? 'neutral'}>{c.type}</Badge></td>
                  <td className="py-3 pr-3"><Badge tone={riskTone(c.risk)}>{c.risk}</Badge></td>
                  <td className="py-3 pr-3">
                    {c.verified ? (
                      <Badge tone="success"><ShieldCheck size={11} /> verified</Badge>
                    ) : (
                      <Badge tone="danger"><ShieldAlert size={11} /> unverified</Badge>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => onSelectConflict(c)}
                      className="rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300 transition hover:border-lex-500 hover:text-lex-300"
                    >
                      Evidence
                    </button>
                  </td>
                </tr>
              );
            })}
            {conflicts.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-slate-500">No conflicts in this category.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function EvidenceViewer({ result }: { result: AnalysisResult }) {
  const [selected, setSelected] = useState<string | null>(result.evidence[0]?.provisionId ?? null);
  const active = result.evidence.find((e) => e.provisionId === selected) ?? result.evidence[0];
  const prov = active ? getProvision(active.provisionId) : undefined;

  return (
    <Card className="p-5">
      <SectionTitle
        icon={<ShieldCheck size={18} />}
        title="Legal Evidence Viewer"
        subtitle="Exact retrieved statutory text with source URL, version date and SHA-256 content fingerprint."
      />
      <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
          {result.evidence.map((e) => (
            <button
              key={e.provisionId}
              onClick={() => setSelected(e.provisionId)}
              className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                active?.provisionId === e.provisionId
                  ? 'border-lex-500 bg-lex-500/10'
                  : 'border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-lex-300">{e.section}</span>
                {e.verified ? <ShieldCheck size={13} className="text-emerald-400" /> : <ShieldAlert size={13} className="text-rose-400" />}
              </div>
              <span className="text-[10px] text-slate-500">{getFramework(e.frameworkId)?.short}</span>
            </button>
          ))}
        </div>

        {active && prov && (
          <div className="rounded-lg border border-slate-800 bg-ink-900 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-lex-300">{prov.section}</span>
              <Badge tone="info">{getFramework(active.frameworkId)?.short}</Badge>
              <Badge tone={active.verified ? 'success' : 'danger'}>
                {active.verified ? 'verified against source' : 'rejected'}
              </Badge>
              <a
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-[11px] text-lex-400 hover:text-lex-300"
              >
                Official source <ExternalLink size={11} />
              </a>
            </div>
            <p className="mt-2 text-xs font-medium text-slate-300">{prov.title}</p>
            <blockquote className="mt-3 border-l-2 border-lex-500/60 pl-3 text-sm leading-relaxed text-slate-200">
              "{active.quote}"
            </blockquote>
            <div className="mt-4 grid grid-cols-1 gap-2 text-[11px] text-slate-500 sm:grid-cols-2">
              <div>
                <span className="text-slate-400">Document version:</span> {active.versionDate}
              </div>
              <div className="break-all">
                <span className="text-slate-400">SHA-256:</span>{' '}
                <span className="font-mono text-slate-400">{active.sha256.slice(0, 32)}…</span>
              </div>
            </div>
            {active.rejectionReason && (
              <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-[11px] text-rose-300">
                {active.rejectionReason}
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
