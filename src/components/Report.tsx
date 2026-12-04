import { Download } from 'lucide-react';
import { getFramework } from '@/lib/corpus';
import type { AnalysisInput, AnalysisResult } from '@/lib/types';

export function downloadReport(input: AnalysisInput, result: AnalysisResult): void {
  const lines: string[] = [];
  lines.push('====================================================');
  lines.push('  LEXFORGE — CROSS-JURISDICTIONAL COMPLIANCE REPORT');
  lines.push('====================================================');
  lines.push(`Generated: ${new Date(result.generatedAt).toUTCString()}`);
  lines.push(`Product:   ${input.productName}`);
  lines.push(`Feature:   ${input.feature}`);
  lines.push(`Industry:  ${input.industry}`);
  lines.push(`Jurisdictions: ${input.jurisdictions.map((j) => getFramework(j) ?? j).length || input.jurisdictions.join(', ')}`);
  lines.push('');
  lines.push('DISCLAIMER: LexForge generates compliance-engineering drafts,');
  lines.push('not formal legal counsel. Statutory citations are retrieved from');
  lines.push('a curated corpus of official sources and SHA-256 fingerprinted.');
  lines.push('');

  lines.push('--- 1. PRODUCT UNDERSTANDING (Agent 1) ---');
  lines.push(result.understanding.summary);
  lines.push('');

  lines.push('--- 2. VERIFIED EVIDENCE (Agents 2 & 4) ---');
  result.evidence.forEach((e, i) => {
    lines.push(`[${i + 1}] ${e.section} (${getFramework(e.frameworkId)?.name ?? e.frameworkId})`);
    lines.push(`    "${e.quote}"`);
    lines.push(`    Source: ${e.url}`);
    lines.push(`    Version: ${e.versionDate} | SHA-256: ${e.sha256.slice(0, 24)}… | Verified: ${e.verified ? 'YES' : 'REJECTED'}`);
    lines.push('');
  });

  lines.push('--- 3. CONFLICT MATRIX (Agent 3) ---');
  result.conflicts.forEach((c, i) => {
    lines.push(`[${i + 1}] ${c.topic.toUpperCase()} — ${c.type} — risk ${c.risk}`);
    lines.push(`    ${c.obligationA}`);
    lines.push(`    ${c.obligationB}`);
    lines.push(`    ${c.explanation}`);
    lines.push(`    Verification: ${c.verificationNote}`);
    lines.push('');
  });

  lines.push('--- 4. TECHNICAL SOLUTIONS (Agent 5) ---');
  result.solutions.forEach((s, i) => {
    lines.push(`[${i + 1}] ${s.title}`);
    s.measures.forEach((m) => lines.push(`    • ${m}`));
    lines.push(`    Data flow: ${s.dataFlowNote}`);
    lines.push(`    Legality:  ${s.legalityNote}`);
    lines.push('');
  });

  lines.push('--- 5. GENERATED POLICIES (Agent 6) ---');
  result.policies.forEach((p) => {
    lines.push(`## ${p.title}`);
    p.sections.forEach((s) => {
      lines.push(`  ${s.heading}`);
      lines.push(`    ${s.body.replace(/\n/g, '\n    ')}`);
    });
    lines.push('');
  });

  if (result.amendment) {
    lines.push('--- 6. AMENDMENT SIMULATION (Agent 7) — SIMULATION ONLY ---');
    lines.push(result.amendment.scenario.disclaimer);
    lines.push(`Provision: ${result.amendment.scenario.provisionId}`);
    lines.push(`Label:     ${result.amendment.scenario.label}`);
    result.amendment.changedObligations.forEach((o) => lines.push(`  • ${o}`));
    lines.push(`Affected conflicts: ${result.amendment.affectedConflictIds.join(', ') || 'none'}`);
    result.amendment.updatedMeasures.forEach((m) => lines.push(`  ▸ ${m}`));
    lines.push('');
  }

  lines.push('====================================================');
  lines.push('End of report.');

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lexforge-report-${new Date(result.generatedAt).toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function DownloadReportButton({ input, result }: { input: AnalysisInput; result: AnalysisResult }) {
  return (
    <button
      onClick={() => downloadReport(input, result)}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-lex-500 hover:text-lex-300"
    >
      <Download size={13} />
      Download report
    </button>
  );
}
