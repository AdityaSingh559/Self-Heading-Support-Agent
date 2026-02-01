import { Signal, RootCause, ProposedAction, AgentState, ReasoningStep } from '@/types/agent';

export const mockSignals: Signal[] = [
  {
    id: 'sig-001',
    type: 'checkout',
    title: 'Checkout failure spike detected',
    description: 'Payment processing failing for merchants using Stripe integration post-migration',
    severity: 'critical',
    timestamp: new Date(Date.now() - 5 * 60000),
    merchantId: 'merch-cluster',
    merchantName: '47 merchants affected',
    metadata: { errorCode: 'STRIPE_API_MISMATCH', failureRate: 0.23 }
  },
  {
    id: 'sig-002',
    type: 'webhook',
    title: 'Webhook delivery failures',
    description: 'Order confirmation webhooks not reaching merchant endpoints',
    severity: 'high',
    timestamp: new Date(Date.now() - 12 * 60000),
    merchantId: 'merch-203',
    merchantName: 'TechGear Pro',
    metadata: { webhookType: 'order.confirmed', retryCount: 3 }
  },
  {
    id: 'sig-003',
    type: 'api',
    title: 'API rate limit errors',
    description: 'Inventory sync API returning 429 errors during peak hours',
    severity: 'medium',
    timestamp: new Date(Date.now() - 18 * 60000),
    merchantId: 'merch-cluster',
    merchantName: '12 merchants affected',
  },
  {
    id: 'sig-004',
    type: 'ticket',
    title: 'Similar tickets pattern detected',
    description: '"Cart not syncing with new storefront" - 23 tickets in last 2 hours',
    severity: 'high',
    timestamp: new Date(Date.now() - 25 * 60000),
  },
  {
    id: 'sig-005',
    type: 'migration',
    title: 'Migration rollback triggered',
    description: 'Automatic rollback initiated for merchant due to critical errors',
    severity: 'critical',
    timestamp: new Date(Date.now() - 35 * 60000),
    merchantId: 'merch-891',
    merchantName: 'Fashion Forward',
  },
  {
    id: 'sig-006',
    type: 'error',
    title: 'Frontend-backend state mismatch',
    description: 'Product availability showing incorrectly on headless storefronts',
    severity: 'medium',
    timestamp: new Date(Date.now() - 45 * 60000),
    merchantId: 'merch-cluster',
    merchantName: '8 merchants affected',
  },
];

export const mockRootCauses: RootCause[] = [
  {
    id: 'rc-001',
    category: 'platform',
    title: 'Stripe API Version Mismatch',
    description: 'The headless checkout SDK is using Stripe API v2024-01 while the backend expects v2023-10. This causes payment intent creation to fail with STRIPE_API_MISMATCH error.',
    confidence: 0.94,
    evidenceCount: 47,
    affectedMerchants: 47,
    relatedSignals: ['sig-001'],
  },
  {
    id: 'rc-002',
    category: 'migration',
    title: 'Webhook URL Migration Incomplete',
    description: 'During migration, webhook endpoints were updated but some merchants were not re-registered with the new URL structure, causing delivery failures.',
    confidence: 0.87,
    evidenceCount: 15,
    affectedMerchants: 23,
    relatedSignals: ['sig-002', 'sig-004'],
  },
  {
    id: 'rc-003',
    category: 'documentation',
    title: 'Cart API Documentation Outdated',
    description: 'The cart sync documentation references deprecated endpoints. Merchants following old docs are hitting 404 errors.',
    confidence: 0.72,
    evidenceCount: 23,
    affectedMerchants: 23,
    relatedSignals: ['sig-004'],
  },
  {
    id: 'rc-004',
    category: 'merchant_config',
    title: 'Inventory Cache Configuration',
    description: 'Merchants using default cache TTL settings experience stale inventory data. Headless architecture requires lower TTL values.',
    confidence: 0.65,
    evidenceCount: 8,
    affectedMerchants: 8,
    relatedSignals: ['sig-006'],
  },
];

export const mockActions: ProposedAction[] = [
  {
    id: 'act-001',
    type: 'mitigation',
    title: 'Deploy Stripe API Compatibility Layer',
    description: 'Deploy a middleware that translates between Stripe API versions to immediately fix checkout failures.',
    impact: 'Resolves 94% of checkout failures affecting 47 merchants',
    riskLevel: 'medium',
    confidence: 0.94,
    requiresApproval: true,
    status: 'pending',
    reasoning: [
      'Identified API version mismatch from error logs',
      'Pattern matches known Stripe versioning issues',
      'Compatibility layer tested in staging environment',
      'Rollback plan available within 5 minutes'
    ],
    estimatedAffectedMerchants: 47,
  },
  {
    id: 'act-002',
    type: 'proactive_comms',
    title: 'Send Webhook Reconfiguration Notice',
    description: 'Proactively notify affected merchants about webhook URL changes with step-by-step reconfiguration guide.',
    impact: 'Prevents further escalations from 23 merchants',
    riskLevel: 'low',
    confidence: 0.87,
    requiresApproval: false,
    status: 'pending',
    reasoning: [
      'Webhook failures correlate with migration timestamp',
      'URL structure changed in v2.0 migration',
      'Similar pattern resolved successfully last month'
    ],
    estimatedAffectedMerchants: 23,
  },
  {
    id: 'act-003',
    type: 'doc_update',
    title: 'Update Cart Sync Documentation',
    description: 'Update API documentation to reflect new cart endpoints and deprecate old references.',
    impact: 'Reduces future tickets by estimated 40%',
    riskLevel: 'low',
    confidence: 0.72,
    requiresApproval: false,
    status: 'pending',
    reasoning: [
      'Ticket analysis shows documentation confusion',
      'Cart endpoints changed in headless migration',
      'Documentation version is 3 releases behind'
    ],
    estimatedAffectedMerchants: 0,
  },
  {
    id: 'act-004',
    type: 'escalation',
    title: 'Escalate to Platform Engineering',
    description: 'Critical: Migration rollback for Fashion Forward requires engineering investigation of data corruption.',
    impact: 'Prevents potential data loss for high-value merchant',
    riskLevel: 'critical',
    confidence: 0.95,
    requiresApproval: true,
    status: 'pending',
    reasoning: [
      'Automatic rollback indicates critical failure',
      'Data integrity checks failed',
      'Beyond scope of automated remediation',
      'Merchant has $2M+ monthly GMV'
    ],
    estimatedAffectedMerchants: 1,
  },
  {
    id: 'act-005',
    type: 'escalation',
    title: 'Emergency Rollback: Checkout Service',
    description: 'Roll back checkout service to previous stable version due to payment gateway integration failures.',
    impact: 'Restores checkout for 12 merchants within 15 minutes',
    riskLevel: 'high',
    confidence: 0.91,
    requiresApproval: true,
    status: 'pending',
    reasoning: [
      'Payment gateway errors spiking in last 20 min',
      'Deployment of checkout v2.3 coincided with errors',
      'Rollback tested and verified in staging'
    ],
    estimatedAffectedMerchants: 12,
  },
  {
    id: 'act-006',
    type: 'mitigation',
    title: 'Enable API Rate Limit Override',
    description: 'Temporarily increase rate limits for affected merchants during migration sync window.',
    impact: 'Allows 8 merchants to complete sync without 429 errors',
    riskLevel: 'medium',
    confidence: 0.88,
    requiresApproval: true,
    status: 'pending',
    reasoning: [
      '429 errors correlate with sync schedule',
      'Override is time-bounded (4 hours max)',
      'Audit log enabled for all overrides'
    ],
    estimatedAffectedMerchants: 8,
  },
  {
    id: 'act-007',
    type: 'support_guidance',
    title: 'Send Migration Checklist to At-Risk Merchants',
    description: 'Proactive email with pre-migration checklist to 15 merchants scheduled for next batch.',
    impact: 'Reduces migration failures by estimated 30%',
    riskLevel: 'low',
    confidence: 0.85,
    requiresApproval: false,
    status: 'pending',
    reasoning: [
      'Last batch had 22% failure rate',
      'Checklist validated with success cohort',
      'Template already approved by support'
    ],
    estimatedAffectedMerchants: 15,
  },
];

/** High-risk = critical or high severity */
export const isHighRisk = (a: ProposedAction) => a.riskLevel === 'critical' || a.riskLevel === 'high';

export const mockAgentState: AgentState = {
  currentPhase: 'reason',
  isProcessing: true,
  lastUpdated: new Date(),
  signalsProcessed: 1247,
  actionsExecuted: 89,
  accuracy: 0.94,
};

export const mockReasoningSteps: ReasoningStep[] = [
  {
    id: 'step-001',
    phase: 'observe',
    description: 'Ingested 6 new signals from monitoring systems',
    confidence: 1.0,
    timestamp: new Date(Date.now() - 2 * 60000),
    details: 'Sources: Error logs, Support tickets, Webhook failures, Migration tracker'
  },
  {
    id: 'step-002',
    phase: 'observe',
    description: 'Detected correlation between checkout failures and Stripe integration',
    confidence: 0.89,
    timestamp: new Date(Date.now() - 1.5 * 60000),
    details: '47 merchants showing identical error pattern'
  },
  {
    id: 'step-003',
    phase: 'reason',
    description: 'Analyzing error signatures across affected merchants',
    confidence: 0.94,
    timestamp: new Date(Date.now() - 1 * 60000),
    details: 'STRIPE_API_MISMATCH error correlates with SDK version 2024-01'
  },
  {
    id: 'step-004',
    phase: 'reason',
    description: 'Cross-referencing with platform changelog and migration logs',
    confidence: 0.91,
    timestamp: new Date(Date.now() - 0.5 * 60000),
    details: 'Backend Stripe API version not updated in migration batch 7'
  },
];
