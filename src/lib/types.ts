export interface AnalysisInput {
  productName: string;
  feature: string;
  jurisdictions: string[];      // jurisdiction ids
  industry: string;
  activities: string[];         // selected processing activities
  frameworks: string[];         // framework ids
}

export interface ProductUnderstanding {
  summary: string;
  dataCategories: string[];
  purposes: string[];
  processingActivities: string[];
  crossBorderFlows: boolean;
  sensitiveDataInvolved: boolean;
  sectorFrameworks: string[];   // extra framework ids triggered by industry
}

export interface EvidenceRecord {
  provisionId: string;
  frameworkId: string;
  section: string;
  quote: string;
  url: string;
  versionDate: string;
  sha256: string;
  verified: boolean;
  rejectionReason?: string;
}

export type ConflictType =
  | 'direct'
  | 'indirect'
  | 'overlap'
  | 'compatible'
  | 'ambiguity';

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

export interface ConflictRow {
  id: string;
  jurisdictionA: string;        // framework id
  jurisdictionB: string;        // framework id
  topic: string;
  obligationA: string;
  obligationB: string;
  provisionA: string;           // provision id
  provisionB: string;           // provision id
  type: ConflictType;
  explanation: string;
  risk: RiskLevel;
  verified: boolean;
  verificationNote: string;
}

export interface TechnicalSolution {
  conflictId: string;
  title: string;
  measures: string[];
  dataFlowNote: string;
  legalityNote: string;
}

export interface PolicyDocument {
  conflictId: string;
  title: string;
  sections: { heading: string; body: string }[];
}

export interface AgentTrace {
  agent: string;
  status: 'pending' | 'running' | 'done';
  summary: string;
  detailCount?: number;
}

export interface AmendmentScenario {
  frameworkId: string;
  provisionId: string;
  label: string;
  simulatedText: string;
  effectiveDate: string;
  disclaimer: string;
}

export interface AmendmentImpact {
  scenario: AmendmentScenario;
  changedObligations: string[];
  affectedConflictIds: string[];
  newRisks: { description: string; risk: RiskLevel }[];
  updatedMeasures: string[];
  affectedProvisionSnapshot: { section: string; previousSha: string; simulatedSha: string };
}

export interface AnalysisResult {
  understanding: ProductUnderstanding;
  evidence: EvidenceRecord[];
  conflicts: ConflictRow[];
  solutions: TechnicalSolution[];
  policies: PolicyDocument[];
  amendment?: AmendmentImpact;
  generatedAt: string;
}

export interface StoredAnalysis {
  id: string;
  title: string;
  input: AnalysisInput;
  result: AnalysisResult;
  created_at: string;
}
