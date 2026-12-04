import { PROVISIONS, getProvisionsForFramework, type LegalProvision } from './corpus';
import type {
  AnalysisInput,
  AnalysisResult,
  AmendmentImpact,
  AmendmentScenario,
  ConflictRow,
  ConflictType,
  EvidenceRecord,
  PolicyDocument,
  ProductUnderstanding,
  RiskLevel,
  TechnicalSolution,
} from './types';

/* SHA-256 hashing — used for document-version fingerprinting of every piece
   of retrieved statutory text (works in browser and Node via Web Crypto). */
export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback (non-crypto environments): still stable per text.
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < data.length; i++) {
    h1 = Math.imul(h1 ^ data[i], 2654435761);
    h2 = Math.imul(h2 ^ data[i], 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0') +
         (4294967296 * (2097151 & h1) + (h2 >>> 0)).toString(16).padStart(16, '0');
}

/* ---------------- Agent 1: Product Analyzer ---------------- */

export function runProductAnalyzer(input: AnalysisInput): ProductUnderstanding {
  const text = `${input.productName} ${input.feature} ${input.industry} ${input.activities.join(' ')}`.toLowerCase();
  const sensitive =
    /\b(health|medical|biometric|genetic|financial|payment|precise geo|children)\b/.test(text);
  const crossBorder = input.jurisdictions.length > 1;

  const dataCategories: string[] = [];
  if (input.activities.includes('collect-identity')) dataCategories.push('Identity & contact data');
  if (input.activities.includes('collect-behavioral')) dataCategories.push('Behavioural & usage analytics');
  if (input.activities.includes('collect-transactional')) dataCategories.push('Transactional records');
  if (input.activities.includes('audit-records')) dataCategories.push('Audit logs');
  if (sensitive) dataCategories.push('Potentially sensitive / special-category data');

  const purposes: string[] = [];
  if (input.activities.includes('collect-behavioral')) purposes.push('Customer analytics and profiling');
  if (input.activities.includes('personalize')) purposes.push('Personalisation / automated decisioning');
  if (input.activities.includes('audit-records')) purposes.push('Security auditing and accountability');
  if (purposes.length === 0) purposes.push('Service delivery');

  const processingActivities = input.activities.slice();

  const sectorFrameworks: string[] = [];
  if (/\bhealth|medical|hospital|clinic\b/.test(text) && !input.frameworks.includes('hipaa')) {
    sectorFrameworks.push('hipaa');
  }
  if (/\b(finance|bank|insur|payment|lending)\b/.test(text) && !input.frameworks.includes('glba')) {
    sectorFrameworks.push('glba');
  }

  return {
    summary:
      `${input.productName} proposes to operate "${input.feature}" in ${input.jurisdictions.length} ` +
      `jurisdiction(s) for the ${input.industry} industry. The system processes ` +
      `${dataCategories.join(', ').toLowerCase()}. Cross-border data flows are ` +
      `${crossBorder ? 'inherent to the design (multi-jurisdiction operation)' : 'not currently planned'}` +
      `${sensitive ? ', and the feature description indicates potential special-category data, triggering stricter regimes (GDPR Art. 9, PIPA Art. 23)' : ''}.`,
    dataCategories,
    purposes,
    processingActivities,
    crossBorderFlows: crossBorder,
    sensitiveDataInvolved: sensitive,
    sectorFrameworks,
  };
}

/* -------- Agent 2: Regulatory Research (retrieval from corpus) -------- */

const ACTIVITY_KEYWORDS: Record<string, string[]> = {
  'collect-identity': ['collect', 'identity'],
  'collect-behavioral': ['analytics', 'profiling', 'behavioral'],
  'collect-transactional': ['transactional'],
  'personalize': ['profiling', 'automated decision'],
  'cross-border': ['cross-border', 'transfer', 'third country', 'overseas', 'international'],
  'retention': ['retention', 'destroy', 'delete', 'no longer'],
  'audit-records': ['audit', 'records', 'logs'],
  'breach-response': ['breach', 'incident', 'notify', 'leak'],
  'consent-mgmt': ['consent'],
  'security': ['security', 'encryption', 'access control'],
};

function tokenize(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
}

/** Keyword+topic retrieval scoring over the corpus — mimics RAG retrieval. */
export function retrieveProvisions(input: AnalysisInput, understanding: ProductUnderstanding): LegalProvision[] {
  const activeFrameworks = [...input.frameworks, ...understanding.sectorFrameworks];
  const activities = input.activities.length ? input.activities : ['collect-identity'];
  const wantedTopics = new Set<string>();
  activities.forEach((a) => (ACTIVITY_KEYWORDS[a] ?? []).forEach((k) => wantedTopics.add(k)));
  tokenize(input.feature).forEach((t) => wantedTopics.add(t));

  const scored = PROVISIONS.filter((p) => activeFrameworks.includes(p.frameworkId)).map((p) => {
    let score = 0;
    p.topics.forEach((t) => { if (wantedTopics.has(t)) score += 3; });
    p.keywords.forEach((k) => {
      const tk = tokenize(k);
      if (tk.every((w) => wantedTopics.has(w) || input.feature.toLowerCase().includes(w))) score += 2;
    });
    if (understanding.sensitiveDataInvolved && p.keywords.some((k) => /sensit|health|special/.test(k))) score += 2;
    if (understanding.crossBorderFlows && p.topics.includes('cross-border')) score += 3;
    return { p, score };
  });

  const relevant = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  // Always include at least one anchor provision per selected framework.
  const perFramework = new Map<string, LegalProvision>();
  relevant.forEach(({ p }) => {
    if (!perFramework.has(p.frameworkId)) perFramework.set(p.frameworkId, p);
  });
  activeFrameworks.forEach((fw) => {
    if (!perFramework.has(fw)) {
      const first = getProvisionsForFramework(fw)[0];
      if (first) perFramework.set(fw, first);
    }
  });
  return Array.from(perFramework.values());
}

/* ------------- Agent 4: Evidence Verification ------------- */

/** Verifies a citation exists verbatim in the corpus and fingerprints it. */
export async function verifyEvidence(
  provision: LegalProvision,
  quotedText?: string
): Promise<EvidenceRecord> {
  const quote = (quotedText ?? provision.text).trim();
  const source = PROVISIONS.find((p) => p.id === provision.id);
  const verified = !!source && source.text.trim() === quote && !!source.url.startsWith('http');

  return {
    provisionId: provision.id,
    frameworkId: provision.frameworkId,
    section: provision.section,
    quote,
    url: provision.url,
    versionDate: provision.versionDate,
    sha256: await sha256Hex(quote),
    verified,
    rejectionReason: verified ? undefined : 'Quoted text does not match the retrieved statutory source — citation rejected',
  };
}

/* ------------- Agent 3: Legal Conflict Detection ------------- */

interface TopicRule {
  topic: string;
  a: LegalProvision;
  b: LegalProvision;
  type: ConflictType;
  risk: RiskLevel;
  explanation: string;
}

function buildTopicRules(a: LegalProvision, b: LegalProvision): TopicRule[] {
  const topics = a.topics.filter((t) => b.topics.includes(t));
  return topics.map((topic) => {
    let type: ConflictType = 'overlap';
    let risk: RiskLevel = 'medium';
    let explanation = '';

    const deletionPair = a.topics.includes('deletion') && b.topics.includes('deletion');
    const retentionPair = a.topics.includes('retention') && b.topics.includes('retention');
    const crossPair = a.topics.includes('cross-border') && b.topics.includes('cross-border');
    const isProhibition = (p: LegalProvision) => p.text.toLowerCase().includes('prohibited') || p.text.toLowerCase().includes('shall not');

    if (deletionPair && retentionPair) {
      type = 'direct';
      risk = 'critical';
      explanation = `${a.section} mandates deletion once data is no longer necessary, while ${b.section} permits retaining records for security and integrity purposes. A single global deletion pipeline cannot satisfy both: erasing security logs may breach the retention duty, while keeping them may breach the erasure right.`;
    } else if (isProhibition(a) || isProhibition(b)) {
      type = 'direct';
      risk = 'critical';
      explanation = `${a.section} imposes an outright prohibition or blocking condition, while ${b.section} presumes processing or transfer is permitted subject to conditions. Operating a unified global pipeline would violate the prohibition unless jurisdiction-aware routing is enforced.`;
    } else if (crossPair) {
      type = 'indirect';
      risk = 'high';
      explanation = `${a.section} conditions transfers on an adequacy or comparable-protection finding, while ${b.section} imposes a separate authorisation or consent regime. Compliance requires layering both mechanisms on the same data flow.`;
    } else {
      type = 'overlap';
      risk = 'medium';
      explanation = `${a.section} and ${b.section} both regulate this processing purpose with partially divergent scopes. A single harmonised control can satisfy both, but the strictest requirement must be adopted as the baseline.`;
    }

    return { topic, a, b, type, risk, explanation };
  });
}

export function detectConflicts(
  input: AnalysisInput,
  retrieved: LegalProvision[],
  evidence: EvidenceRecord[]
): ConflictRow[] {
  const verifiedIds = new Set(evidence.filter((e) => e.verified).map((e) => e.provisionId));
  const usable = retrieved.filter((p) => verifiedIds.has(p.id));
  const rows: ConflictRow[] = [];

  for (let i = 0; i < usable.length; i++) {
    for (let j = i + 1; j < usable.length; j++) {
      const a = usable[i];
      const b = usable[j];
      if (a.frameworkId === b.frameworkId) continue;
      const shared = a.topics.filter((t) => b.topics.includes(t));
      if (shared.length === 0) continue;

      const rules = buildTopicRules(a, b);
      for (const rule of rules) {
        rows.push({
          id: `cf-${a.id}-${b.id}-${rule.topic}`,
          jurisdictionA: a.frameworkId,
          jurisdictionB: b.frameworkId,
          topic: rule.topic,
          obligationA: `${a.section} — ${a.title}`,
          obligationB: `${b.section} — ${b.title}`,
          provisionA: a.id,
          provisionB: b.id,
          type: rule.type,
          explanation: rule.explanation,
          risk: rule.risk,
          verified: true,
          verificationNote: `Both citations verified against retrieved statutory text (SHA-256 fingerprinted).`,
        });
      }
    }
  }

  if (rows.length === 0 && usable.length > 0) {
    // Fallback: report a compatible row so the matrix is never empty.
    const a = usable[0];
    const b = usable[1] ?? usable[0];
    rows.push({
      id: `cf-${a.id}-${b.id}-compatible`,
      jurisdictionA: a.frameworkId,
      jurisdictionB: b.frameworkId,
      topic: a.topics[0] ?? 'general',
      obligationA: `${a.section} — ${a.title}`,
      obligationB: `${b.section} — ${b.title}`,
      provisionA: a.id,
      provisionB: b.id,
      type: 'compatible',
      explanation: `No structural contradiction detected between the retrieved provisions for this processing profile. Requirements are compatible; adopt the stricter standard as the global baseline.`,
      risk: 'low',
      verified: true,
      verificationNote: 'Citations verified; no opposing obligations found in the retrieved corpus.',
    });
  }

  return rows;
}

/* -------- Agent 5: Compliance Architect (technical solutions) -------- */

const MEASURE_LIBRARY: Record<string, { title: string; measures: string[]; dataFlowNote: string; legalityNote: string }> = {
  deletion: {
    title: 'Partitioned erasure with audited retention hold',
    measures: [
      'Implement a logical data-partition keyed by jurisdiction so deletion requests execute per-regime, not globally.',
      'Route GDPR Art. 17 erasure to the analytics partition immediately; move CCPA § 1798.105(c)-eligible security records into a WORM (write-once-read-many) audit vault with restricted access.',
      'Emit a signed deletion-certificate event for every erased record so the controller can evidence compliance on request.',
    ],
    dataFlowNote: 'Deletion propagates asynchronously through the event bus with a tombstone record; backups expire on a 35-day rotation aligned to the shortest retention duty.',
    legalityNote: 'No statutory right is weakened: erasure is honoured in full for personal data, and the retention exception is applied only to the narrow security-log category the statute itself authorises.',
  },
  'cross-border': {
    title: 'Jurisdiction-aware transfer gateway with layered transfer instruments',
    measures: [
      'Deploy a regional data-plane: EU/EEA traffic terminates in an EU region, China-PIPL traffic terminates in-country, and only aggregated or pseudonymised derivatives leave each region.',
      'Attach the correct transfer instrument per corridor: EU SCCs under Art. 46 for EU→US, PIPL Art. 38 standard contract for CN outbound, PDPA s 26 comparable-protection assessment for SG outbound.',
      'Enforce field-level pseudonymisation before any record crosses a regional boundary so the transferred dataset no longer identifies individuals.',
    ],
    dataFlowNote: 'A policy-engine sidecar inspects every egress request against the corridor matrix and blocks transfers lacking a valid instrument id in the request metadata.',
    legalityNote: 'Every transfer proceeds under the mechanism the source statute itself provides; no obligation is bypassed and no transfer occurs without a documented legal basis.',
  },
  breach: {
    title: 'Harmonised breach-response runbook with per-regime clocks',
    measures: [
      'Stand up a single incident-intake pipeline that fans out to regime-specific notification clocks: 72h under GDPR Art. 33, without-delay reporting under PIPA Art. 28(9), and Regulator + data subject notice under POPIA s 22.',
      'Auto-generate the regulator notification pack from the incident record (scope, categories, volume, mitigation) to compress preparation time.',
      'Track per-jurisdiction acknowledgement status on a shared incident dashboard to prove each clock was met.',
    ],
    dataFlowNote: 'Incident metadata (not raw personal data) is replicated to the compliance region for reporting; raw evidence stays in its origin region under legal hold.',
    legalityNote: 'The strictest notification deadline governs the internal SLA; no regime receives a diluted notification.',
  },
  retention: {
    title: 'Policy-as-code retention scheduler',
    measures: [
      'Encode each statutory retention rule as a machine-readable policy (framework, provision id, max-hold period) evaluated by a scheduler.',
      'Apply the shortest applicable retention period per data category and jurisdiction; surface upcoming expiries to the data owner 30 days ahead.',
      'On expiry, trigger the deletion workflow with a signed certificate, satisfying PDPA s 20(1), PIPA Art. 28(1) and APP 11.2 concurrently.',
    ],
    dataFlowNote: 'Retention policies live beside the data catalogue; the scheduler only ever acts on records whose jurisdiction tag matches the policy.',
    legalityNote: 'Retention limits are enforced, not relaxed: the system deletes at the earliest lawful date across all overlapping regimes.',
  },
  security: {
    title: 'Uniform high-water-mark security baseline',
    measures: [
      'Enforce AES-256 encryption at rest and TLS 1.3 in transit universally, satisfying GDPR Art. 32, PIPA Art. 28(3), 45 CFR § 164.312(a)(2)(iv) and 16 CFR § 314.4(h) simultaneously.',
      'Deploy role-based access control with least privilege and quarterly access recertification (HIPAA § 164.312(a)(1)).',
      'Enable immutable, time-stamped audit logging on all personal-data reads and writes (HIPAA § 164.312(b), GDPR Art. 30).',
    ],
    dataFlowNote: 'Encryption keys are held in region-scoped KMS instances; no key material leaves its jurisdiction, keeping plaintext operation jurisdiction-local.',
    legalityNote: 'The baseline adopts the strictest applicable safeguard per control; no mandatory safeguard is substituted with a weaker alternative.',
  },
  audit: {
    title: 'Unified processing record and audit-trail service',
    measures: [
      'Maintain a living record of processing activities covering purposes, categories and recipients to satisfy GDPR Art. 30(1) and PIPL Art. 55 impact-report duties from one source.',
      'Stream immutable audit events into an append-only store with hash-chained entries so tampering is detectable.',
      'Generate the PIPL Art. 55 protection-impact report and the GDPR records-of-processing export directly from the same catalogue to eliminate drift.',
    ],
    dataFlowNote: 'Audit events are written first to the local region, then hash-chained into a global evidence ledger containing only metadata.',
    legalityNote: 'Accountability documentation is additive: nothing is removed from any statutory record-keeping duty.',
  },
  consent: {
    title: 'Consent-orchestration layer with regime-specific semantics',
    measures: [
      'Model consent per regime: GDPR Art. 6(1)(a) and POPIA s 11(1) require opt-in; CCPA § 1798.120 requires an opt-out ("Do Not Sell/Share") honoured globally regardless of residence.',
      'Persist consent receipts (timestamp, scope, UI version) as evidence and propagate revocation to all downstream processors in near-real-time.',
      'Gate profiling features on the consent state of the user\u2019s strongest applicable regime.',
    ],
    dataFlowNote: 'Consent state is cached at the edge per region; revocation events broadcast to analytics consumers within 60 seconds.',
    legalityNote: 'The strictest consent semantics apply globally; opt-out rights are honoured even where not strictly required, never the reverse.',
  },
  localization: {
    title: 'In-country primary storage with controlled egress',
    measures: [
      'Provision primary storage for in-scope records inside the country (PIPL Art. 40 localisation for CIIO/volume thresholds).',
      'Any outbound copy requires a passed security assessment or standard-contract execution before the egress route is opened.',
      'Keep decryption keys in-country so cross-border support access is limited to metadata under documented approval.',
    ],
    dataFlowNote: 'A border service fronts the localised store and rejects egress requests lacking a valid assessment reference.',
    legalityNote: 'Localisation and assessment duties are implemented literally; no egress occurs outside the statutory mechanisms.',
  },
  analytics: {
    title: 'Privacy-preserving analytics pipeline',
    measures: [
      'Apply data minimisation at ingestion (GDPR Art. 5(1)(c)): collect only fields with a documented purpose, drop free-text and identifiers at source.',
      'Run cohort analytics on k-anonymised aggregates with a re-identification risk threshold; block queries that return small cells.',
      'Honour CCPA § 1798.120 opt-out signals by excluding the user from sharing-worthy computations before aggregation, not after.',
    ],
    dataFlowNote: 'Raw identifiers never enter the analytics warehouse; only pseudonymised keys with scoped join authority do.',
    legalityNote: 'Analytics proceed on data minimised and protected to the strictest applicable standard; no notice or consent duty is bypassed.',
  },
};

export function architectSolutions(conflicts: ConflictRow[]): TechnicalSolution[] {
  const seen = new Set<string>();
  const out: TechnicalSolution[] = [];
  for (const c of conflicts) {
    const key = MEASURE_LIBRARY[c.topic] ? c.topic : 'security';
    if (seen.has(key + c.jurisdictionA + c.jurisdictionB) && key !== 'deletion' && key !== 'cross-border') continue;
    seen.add(key + c.jurisdictionA + c.jurisdictionB);
    const lib = MEASURE_LIBRARY[key];
    out.push({
      conflictId: c.id,
      title: lib.title,
      measures: lib.measures,
      dataFlowNote: lib.dataFlowNote,
      legalityNote: lib.legalityNote,
    });
  }
  return out;
}

/* -------- Agent 6: Policy Generator -------- */

export function generatePolicies(conflicts: ConflictRow[], solutions: TechnicalSolution[]): PolicyDocument[] {
  return conflicts.slice(0, 8).map((c) => {
    const sol = solutions.find((s) => s.conflictId === c.id);
    return {
      conflictId: c.id,
      title: `Compliance Policy — ${c.topic.toUpperCase()} (${c.jurisdictionA.toUpperCase()} × ${c.jurisdictionB.toUpperCase()})`,
      sections: [
        {
          heading: '1. Purpose & scope',
          body: `This policy governs ${c.topic} processing for the analysed feature, addressing obligations arising under ${c.obligationA} and ${c.obligationB}. It applies to all systems, personnel and processors handling in-scope data.`,
        },
        {
          heading: '2. Conflict summary',
          body: c.explanation,
        },
        {
          heading: '3. Technical controls',
          body: (sol?.measures ?? ['Adopt the strictest applicable baseline control.']).map((m) => `• ${m}`).join('\n'),
        },
        {
          heading: '4. Data-flow rules',
          body: sol?.dataFlowNote ?? 'Data flows follow the default regional routing policy.',
        },
        {
          heading: '5. Legality statement',
          body: `${sol?.legalityNote ?? 'No statutory obligation is modified or omitted.'} Evidence: ${c.obligationA}; ${c.obligationB}. Verification: ${c.verificationNote}`,
        },
      ],
    };
  });
}

/* -------- Agent 7: Regulatory Monitoring (amendment simulation) -------- */

export function simulateAmendment(
  scenario: AmendmentScenario,
  conflicts: ConflictRow[],
  previousSha: string
): AmendmentImpact {
  const affected = conflicts.filter(
    (c) => c.provisionA === scenario.provisionId || c.provisionB === scenario.provisionId
  );

  return {
    scenario,
    changedObligations: [
      `Amended text replaces the prior version of ${scenario.provisionId} (labelled "${scenario.label}"); the simulated provision now reads as injected.`,
      `Obligations referencing the amended section must be re-evaluated against the new wording effective ${scenario.effectiveDate}.`,
    ],
    affectedConflictIds: affected.map((c) => c.id),
    newRisks: affected.length
      ? affected.map((c) => ({
          description: `Conflict ${c.id} (${c.jurisdictionA} × ${c.jurisdictionB}, topic "${c.topic}") is directly touched by the amendment and its risk rating must be revisited.`,
          risk: c.risk,
        }))
      : [{ description: 'No previously detected conflict cites the amended provision; no dormant risk identified.', risk: 'low' as RiskLevel }],
    updatedMeasures: [
      'Re-run the Compliance Architect on affected conflict rows; regenerate policy documents referencing the amended section.',
      'Version-pin the amended provision in the retention/consent policy engine and schedule enforcement for the effective date.',
      'Notify legal engineering to validate that no technical control depends on the superseded wording.',
    ],
    affectedProvisionSnapshot: {
      section: scenario.provisionId,
      previousSha,
      simulatedSha: 'pending-hash',
    },
  };
}

/* ---------------- Full pipeline ---------------- */

export async function runFullAnalysis(input: AnalysisInput): Promise<AnalysisResult> {
  const understanding = runProductAnalyzer(input);
  const retrieved = retrieveProvisions(input, understanding);

  const evidence: EvidenceRecord[] = [];
  for (const p of retrieved) {
    evidence.push(await verifyEvidence(p));
  }

  const conflicts = detectConflicts(input, retrieved, evidence);
  const solutions = architectSolutions(conflicts);
  const policies = generatePolicies(conflicts, solutions);

  return {
    understanding,
    evidence,
    conflicts,
    solutions,
    policies,
    generatedAt: new Date().toISOString(),
  };
}
