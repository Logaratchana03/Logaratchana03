import { useState } from 'react';
import { Radar, FlaskConical, AlertTriangle } from 'lucide-react';
import { getFramework, getProvision, getProvisionsForFramework } from '@/lib/corpus';
import type { AmendmentImpact, AmendmentScenario, AnalysisResult } from '@/lib/types';
import { Badge, Card, riskTone, SectionTitle } from './ui';

interface Props {
  result: AnalysisResult;
  onSimulate: (scenario: AmendmentScenario) => Promise<AmendmentImpact>;
}

export function AmendmentSimulator({ result, onSimulate }: Props) {
  const frameworkIds = Array.from(new Set(result.evidence.map((e) => e.frameworkId)));
  const [frameworkId, setFrameworkId] = useState(frameworkIds[0] ?? '');
  const provisions = getProvisionsForFramework(frameworkId);
  const [provisionId, setProvisionId] = useState(provisions[0]?.id ?? '');
  const [text, setText] = useState('');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [impact, setImpact] = useState<AmendmentImpact | null>(null);

  const pickFramework = (id: string) => {
    setFrameworkId(id);
    const first = getProvisionsForFramework(id)[0];
    setProvisionId(first?.id ?? '');
  };

  const run = async () => {
    const prov = getProvision(provisionId);
    if (!prov || !text.trim()) return;
    setBusy(true);
    try {
      const scenario: AmendmentScenario = {
        frameworkId,
        provisionId,
        label: label.trim() || `Simulated amendment to ${prov.section}`,
        simulatedText: text.trim(),
        effectiveDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
        disclaimer: 'SIMULATION ONLY — this is a user-injected hypothetical amendment, not an actual legal change. It must not be relied upon as current law.',
      };
      const result2 = await onSimulate(scenario);
      setImpact(result2);
    } finally {
      setBusy(false);
    }
  };

  const currentProvision = getProvision(provisionId);

  return (
    <Card className="p-5">
      <SectionTitle
        icon={<Radar size={18} />}
        title="Regulatory Amendment Simulator"
        subtitle="Agent 7 — inject a hypothetical amendment and watch the pipeline reassess affected obligations. Simulations are always labelled and never mixed into verified law."
      />

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={frameworkId}
              onChange={(e) => pickFramework(e.target.value)}
              className="rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-lex-500"
            >
              {frameworkIds.map((id) => (
                <option key={id} value={id}>{getFramework(id)?.short ?? id}</option>
              ))}
            </select>
            <select
              value={provisionId}
              onChange={(e) => setProvisionId(e.target.value)}
              className="rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-lex-500"
            >
              {provisions.map((p) => (
                <option key={p.id} value={p.id}>{p.section} — {p.title}</option>
              ))}
            </select>
          </div>

          {currentProvision && (
            <div className="rounded-lg border border-slate-800 bg-ink-900 p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Current statutory text (verified)</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">"{currentProvision.text}"</p>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-slate-300">Simulated amendment label</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Proposed shortening of the breach window to 24 hours"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-lex-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-300">Injected amended provision text</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="Paste the hypothetical new statutory wording…"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-xs leading-relaxed text-slate-100 outline-none focus:border-lex-500"
            />
          </div>

          <button
            onClick={run}
            disabled={busy || !text.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-gold-400 px-4 py-2 text-sm font-semibold text-ink-950 transition hover:bg-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FlaskConical size={15} />
            {busy ? 'Reassessing…' : 'Simulate amendment impact'}
          </button>
        </div>

        <div>
          {impact ? (
            <div className="animate-lex-fade-up space-y-3 rounded-lg border border-gold-400/40 bg-gold-400/5 p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-gold-400" />
                <span className="text-xs font-semibold text-gold-300">Simulation result — not actual law</span>
              </div>
              <p className="text-[11px] text-slate-400">{impact.scenario.disclaimer}</p>

              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Changed obligations</p>
                <ul className="mt-1 space-y-1 text-xs text-slate-300">
                  {impact.changedObligations.map((o, i) => <li key={i}>• {o}</li>)}
                </ul>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Affected conflicts ({impact.affectedConflictIds.length})</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {impact.affectedConflictIds.map((id) => (
                    <span key={id} className="rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">{id}</span>
                  ))}
                  {impact.affectedConflictIds.length === 0 && <span className="text-xs text-slate-500">None — dormant obligation.</span>}
                </div>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">New / revisited risks</p>
                <ul className="mt-1 space-y-1.5 text-xs text-slate-300">
                  {impact.newRisks.map((r, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Badge tone={riskTone(r.risk)}>{r.risk}</Badge>
                      <span>{r.description}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Updated technical measures</p>
                <ul className="mt-1 space-y-1 text-xs text-slate-300">
                  {impact.updatedMeasures.map((m, i) => <li key={i}>▸ {m}</li>)}
                </ul>
              </div>

              <div className="border-t border-gold-400/20 pt-2 font-mono text-[10px] text-slate-500">
                version pin: {impact.affectedProvisionSnapshot.section} · previous sha {impact.affectedProvisionSnapshot.previousSha.slice(0, 16)}… → simulated sha {impact.affectedProvisionSnapshot.simulatedSha.slice(0, 16)}…
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-48 items-center justify-center rounded-lg border border-dashed border-slate-800 p-6 text-center">
              <p className="text-xs text-slate-500">
                Inject a hypothetical amendment on the left.<br />
                Agent 7 will diff it against the verified current text, identify affected conflict rows, and regenerate recommendations — clearly flagged as a simulation.
              </p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
