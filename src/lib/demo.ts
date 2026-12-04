import type { AnalysisInput, StoredAnalysis } from './types';

export const DEMO_INPUT: AnalysisInput = {
  productName: 'Helio Analytics Cloud',
  feature: 'Cross-border customer analytics platform with behavioural profiling, international data processing, audit-record storage, and customer access/deletion request handling',
  jurisdictions: ['eu', 'us-ca', 'br', 'sg', 'cn'],
  industry: 'Technology / SaaS',
  activities: [
    'collect-identity',
    'collect-behavioral',
    'cross-border',
    'retention',
    'audit-records',
    'breach-response',
    'security',
    'consent-mgmt',
  ],
  frameworks: ['gdpr', 'ccpa', 'lgpd', 'pdpa-sg', 'pipl'],
};

export const ALL_ACTIVITIES: { id: string; label: string }[] = [
  { id: 'collect-identity', label: 'Collect identity / contact data' },
  { id: 'collect-behavioral', label: 'Collect behavioural & usage data' },
  { id: 'collect-transactional', label: 'Process transactional records' },
  { id: 'personalize', label: 'Personalisation / automated decisioning' },
  { id: 'cross-border', label: 'Cross-border data transfers' },
  { id: 'retention', label: 'Long-term data retention' },
  { id: 'audit-records', label: 'Store audit records' },
  { id: 'breach-response', label: 'Handle breach notification' },
  { id: 'consent-mgmt', label: 'Manage consent / opt-outs' },
  { id: 'security', label: 'Apply technical security measures' },
];

export const INDUSTRIES = [
  'Technology / SaaS',
  'Healthcare',
  'Financial Services',
  'Retail / E-commerce',
  'Manufacturing',
  'Media',
];
