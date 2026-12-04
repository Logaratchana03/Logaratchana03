import { useCallback, useEffect, useState } from 'react';
import { Scale, History, Trash2, X, ShieldCheck, Loader2 } from 'lucide-react';
import { AgentWorkflow } from '@/components/AgentWorkflow';
import { AmendmentSimulator } from '@/components/AmendmentSimulator';
import { InputPanel } from '@/components/InputPanel';
import { ConflictMatrix, EvidenceViewer } from '@/components/Matrix';
import { ProductSummary, PoliciesPanel, SolutionsPanel } from '@/components/Solutions';
import { DownloadReportButton } from '@/components/Report';
import { Badge, Card } from '@/components/ui';
import { getFramework, getProvision } from '@/lib/corpus';
import { DEMO_INPUT } from '@/lib/demo';
import { runFullAnalysis, sha256Hex, simulateAmendment } from '@/lib/engine';
import { deleteAnalysis, listAnalyses, saveAnalysis } from '@/lib/store';
import type {
  AgentTrace,
  AmendmentScenario,
  AnalysisInput,
  AnalysisResult,
  ConflictRow,
  StoredAnalysis,
} from '@/lib/types';

const INITIAL_TRACES: AgentTrace[] = [
  'Product Analyzer',
  'Regulatory Research',
  'Legal Conflict',
  'Evidence Verification',
  'Compliance Architect',
  'Policy Generator',
  'Regulatory Monitoring',
].map((agent) => ({ agent, status: 'pending', summary: '' }));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function App() {
  const [traces, setTraces] = useState<AgentTrace[]>(INITIAL_TRACES);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [input, setInput] = useState<AnalysisInput>(DEMO_INPUT);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<StoredAnalysis[]>([]);
  const [selectedConflict, setSelectedConflict] = useState<ConflictRow | null>(null);

  const refreshRecent = useCallback(() => {
    listAnalyses()
      .then(setRecent)
      .catch(() => setRecent([]));
  }, []);

  useEffect(refreshRecent, [refreshRecent]);

  const runAnalysis = async (analysisInput: AnalysisInput) => {
    setRunning(true);
    setError(null);
    setResult(null);
    setSelectedConflict(null);
    setTraces(INITIAL_TRACES.map((t) => ({ ...t })));
    setInput(analysisInput);

    const advance = async (idx: number, summary: string, detailCount?: number) => {
      setTraces((prev) => prev.map((t, i) => (i === idx ? { ...t, status: 'done', summary, detailCount } : t)));
    };

    try {
      // Agents 1–3 run inside the engine; we stage the UI so the collaboration
      // workflow is visible step by step.
      setTraces((prev) => prev.map((t, i) => (i === 0 ? { ...t, status: 'running' } : t)));
      await sleep(700);
      const full = await runFullAnalysis(analysisInput);

      await advance(0, full.understanding.summary.slice(0, 80) + '…');
      setTraces((prev) => prev.map((t, i) => (i === 1 ? { ...t, status: 'running' } : t)));
      await sleep(500);
      await advance(1, `Retrieved ${full.evidence.length} statutory provisions from official sources`, full.evidence.length);
      setTraces((prev) => prev.map((t, i) => (i === 3 ? { ...t, status: 'running' } : t)));
      await sleep(500);
      const verified = full.evidence.filter((e) => e.verified).length;
      await advance(3, `${verified}/${full.evidence.length} citations verified & SHA-256 fingerprinted`, verified);
      setTraces((prev) => prev.map((t, i) => (i === 2 ? { ...t, status: 'running' } : t)));
      await sleep(500);
      await advance(2, `${full.conflicts.length} conflict relations detected across ${analysisInput.jurisdictions.length} jurisdictions`, full.conflicts.length);
      setTraces((prev) => prev.map((t, i) => (i === 4 ? { ...t, status: 'running' } : t)));
      await sleep(500);
      await advance(4, `${full.solutions.length} technical remediation plans drafted`, full.solutions.length);
      setTraces((prev) => prev.map((t, i) => (i === 5 ? { ...t, status: 'running' } : t)));
      await sleep(400);
      await advance(5, `${full.policies.length} compliance policies generated`, full.policies.length);
      await advance(6, 'Monitoring active — ready to reassess on simulated amendments');
      await sleep(200);

      setResult(full);
      try {
        await saveAnalysis(analysisInput, full);
        refreshRecent();
      } catch {
        /* persistence is best-effort; analysis remains visible */
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed unexpectedly.');
    } finally {
      setRunning(false);
    }
  };

  const handleSimulate = async (scenario: AmendmentScenario) => {
    if (!result) throw new Error('No analysis to reassess');
    const prev = result.evidence.find((e) => e.provisionId === scenario.provisionId);
    const impact = simulateAmendment(scenario, result.conflicts, prev?.sha256 ?? '');
    impact.affectedProvisionSnapshot.simulatedSha = await sha256Hex(scenario.simulatedText);
    setResult({ ...result, amendment: impact });
    return impact;
  };

  const loadRecent = (a: StoredAnalysis) => {
    setInput(a.input);
    setResult(a.result);
    setTraces(
      INITIAL_TRACES.map((t) => ({
        ...t,
        status: 'done',
        summary:
          t.agent === 'Evidence Verification'
            ? `${a.result.evidence.filter((e) => e.verified).length} citations verified`
            : t.agent === 'Legal Conflict'
            ? `${a.result.conflicts.length} conflicts detected`
            : 'Loaded from saved analysis',
      }))
    );
    setSelectedConflict(null);
  };

  const riskCounts = result
    ? ['critical', 'high', 'medium', 'low'].map(
        (r) => ({ r, n: result.conflicts.filter((c) => c.risk === r).length })
      )
    : [];

  return (
    <div className="min-h-screen bg-ink-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-lex-500/15 shadow-glow">
            <Scale size={18} className="text-lex-400" />
          </div>
          <div className="flex-1">
            <h1 className="text-base font-bold tracking-tight text-white">
              LEX<span className="text-lex-400">FORGE</span>
            </h1>
            <p className="text-[11px] text-slate-500">Cross-Jurisdictional Regulatory Conflict Resolver</p>
          </div>
          {result && <DownloadReportButton input={input} result={result} />}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <div className="grid gap-5 xl:grid-cols-[1fr_280px]">
          <div className="space-y-5">
            <InputPanel onRun={runAnalysis} running={running} />

            <Card className="p-5">
              <h3 className="text-sm font-semibold tracking-wide text-slate-100">Seven-Agent Collaboration Workflow</h3>
              <p className="mb-4 mt-0.5 text-xs text-slate-400">
                Agents run as a coordinated pipeline; every downstream agent consumes only verified upstream output.
              </p>
              <AgentWorkflow traces={traces} />
            </Card>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
                {error}
              </div>
            )}

            {result && (
              <div className="animate-lex-fade-up space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="info">{result.conflicts.length} conflicts</Badge>
                  <Badge tone="success">{result.evidence.filter((e) => e.verified).length} verified citations</Badge>
                  {riskCounts.map(({ r, n }) =>
                    n > 0 ? <Badge key={r} tone={r === 'critical' ? 'danger' : r === 'high' ? 'warning' : r === 'medium' ? 'info' : 'success'}>{n} {r}</Badge> : null
                  )}
                </div>

                {selectedConflict && (
                  <Card className="border-lex-500/40 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                          <ShieldCheck size={16} className="text-emerald-400" />
                          Supporting evidence for conflict
                        </h3>
                        <p className="mt-1 text-xs text-slate-400">{selectedConflict.explanation}</p>
                      </div>
                      <button onClick={() => setSelectedConflict(null)} className="text-slate-500 hover:text-slate-300">
                        <X size={16} />
                      </button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {[selectedConflict.provisionA, selectedConflict.provisionB].map((pid) => {
                        const prov = getProvision(pid);
                        const ev = result.evidence.find((e) => e.provisionId === pid);
                        if (!prov || !ev) return null;
                        return (
                          <div key={pid} className="rounded-lg border border-slate-800 bg-ink-900 p-3">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs text-lex-300">{prov.section}</span>
                              <a href={prov.url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-lex-400 hover:underline">
                                source
                              </a>
                            </div>
                            <blockquote className="mt-2 border-l-2 border-lex-500/50 pl-2 text-[11px] leading-relaxed text-slate-300">
                              "{ev.quote}"
                            </blockquote>
                            <p className="mt-2 text-[10px] text-slate-500">
                              {getFramework(ev.frameworkId)?.short} · {ev.versionDate} · sha {ev.sha256.slice(0, 12)}…
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}

                <ProductSummary result={result} />
                <ConflictMatrix result={result} onSelectConflict={setSelectedConflict} />
                <EvidenceViewer result={result} />
                <SolutionsPanel result={result} conflicts={result.conflicts} />
                <PoliciesPanel result={result} />
                <AmendmentSimulator result={result} onSimulate={handleSimulate} />
              </div>
            )}

            {!result && !running && (
              <Card className="p-8 text-center">
                <p className="text-sm text-slate-400">
                  Configure an analysis above (or use the pre-loaded demo scenario) and press
                  <span className="font-medium text-lex-300"> Run analysis</span> to launch the agent pipeline.
                </p>
              </Card>
            )}
          </div>

          <aside className="space-y-4">
            <Card className="p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <History size={13} /> Recent analyses
              </h3>
              <div className="mt-3 space-y-1.5">
                {recent.length === 0 && (
                  <p className="text-[11px] text-slate-500">Saved analyses will appear here after your first run.</p>
                )}
                {recent.map((a) => (
                  <div key={a.id} className="group flex items-center gap-2 rounded-lg border border-slate-800 bg-ink-900 px-2.5 py-2">
                    <button onClick={() => loadRecent(a)} className="flex-1 text-left">
                      <p className="truncate text-[11px] font-medium text-slate-300 group-hover:text-lex-300">{a.title}</p>
                      <p className="text-[10px] text-slate-500">{new Date(a.created_at).toLocaleString()}</p>
                    </button>
                    <button
                      onClick={async () => {
                        await deleteAnalysis(a.id).catch(() => undefined);
                        refreshRecent();
                      }}
                      className="text-slate-600 opacity-0 transition group-hover:opacity-100 hover:text-rose-400"
                      aria-label="Delete analysis"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Evidence integrity</h3>
              <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-400">
                <li>• Every citation is retrieved from a curated corpus of official statutory sources (EUR-Lex, eCFR, Planalto, SSO Singapore, gov.za, KLRI, OAIC).</li>
                <li>• Retrieved text is SHA-256 fingerprinted and version-stamped; quotations that do not match the source are rejected automatically.</li>
                <li>• LexForge never invents sections, quotes or regulations — conflicts are only asserted where both provisions verified.</li>
                <li>• Amendment simulations are always labelled as simulations and never merged into the verified corpus.</li>
              </ul>
            </Card>

            <Card className="p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Limitation disclosure</h3>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                LexForge runs its retrieval and reasoning pipeline locally over the bundled corpus; no live connection to a
                paid legal database is used. Provisions are sourced from the official publications listed with each citation.
                Output is a compliance-engineering draft, not formal legal counsel.
              </p>
            </Card>
          </aside>
        </div>

        {running && (
          <div className="fixed bottom-5 right-5 flex items-center gap-2 rounded-full border border-lex-500/50 bg-ink-900 px-4 py-2 text-xs text-lex-300 shadow-glow">
            <Loader2 size={14} className="animate-spin" />
            Agents collaborating…
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-5 text-center text-[11px] text-slate-600">
        LEXFORGE — evidence-first regulatory engineering. Compliance drafts, not legal advice.
      </footer>
    </div>
  );
}
