/**
 * Transform backend API responses to frontend types
 */

import type { Signal, RootCause, ProposedAction, ReasoningStep } from '@/types/agent';
import type { SignalsResponse, Hypothesis, BackendAction, StatsResponse } from './api';
import { getMerchantDisplayName } from './merchant-display';

const BACKEND_TO_FRONTEND_CATEGORY: Record<string, RootCause['category']> = {
  migration_config_error: 'migration',
  platform_regression: 'platform',
  documentation_gap: 'documentation',
  merchant_implementation_error: 'merchant_config',
  infrastructure_issue: 'platform',
};

const BACKEND_TO_FRONTEND_ACTION_TYPE: Record<string, ProposedAction['type']> = {
  batch_config_update: 'mitigation',
  migration_rollback: 'escalation',
  emergency_hotfix: 'escalation',
  proactive_outreach: 'proactive_comms',
  merchant_guidance: 'support_guidance',
};

const BACKEND_RISK_TO_SEVERITY: Record<string, ProposedAction['riskLevel']> = {
  low: 'low',
  medium: 'medium',
  high: 'high',
  critical: 'critical',
};

export function transformSignals(signalsData: SignalsResponse): Signal[] {
  const signals: Signal[] = [];
  const ts = new Date(signalsData.timestamp);

  // Ticket signals
  if (signalsData.signals.tickets.total > 0) {
    const ticketCount = signalsData.signals.tickets.total;
    const isCheckoutSpike = signalsData.signals.tickets.checkout_spike ?? false;
    signals.push({
      id: 'sig-tickets',
      type: 'ticket',
      title: isCheckoutSpike
        ? 'Checkout failure spike detected'
        : `Ticket volume spike (${ticketCount} open)`,
      description: isCheckoutSpike
        ? `${signalsData.signals.tickets.checkout_count_30min ?? ticketCount} checkout tickets in last 30 min`
        : `${signalsData.signals.tickets.critical_count} critical priority tickets`,
      severity: ticketCount > 10 ? 'critical' : ticketCount > 5 ? 'high' : 'medium',
      timestamp: ts,
      merchantName: `${ticketCount} tickets`,
      metadata: signalsData.signals.tickets.by_category,
    });
  }

  // API error signals
  if (signalsData.signals.api_errors.total > 0) {
    const total = signalsData.signals.api_errors.total;
    signals.push({
      id: 'sig-api',
      type: 'api',
      title: 'API error spike',
      description: `${total} API errors across endpoints`,
      severity: total > 20 ? 'critical' : total > 10 ? 'high' : 'medium',
      timestamp: ts,
      metadata: signalsData.signals.api_errors.by_endpoint,
    });
  }

  // Webhook failure signals
  if (signalsData.signals.webhook_failures.total > 0) {
    const total = signalsData.signals.webhook_failures.total;
    signals.push({
      id: 'sig-webhook',
      type: 'webhook',
      title: 'Webhook delivery failures',
      description: `${total} webhook deliveries failed`,
      severity: total > 5 ? 'high' : 'medium',
      timestamp: ts,
      metadata: signalsData.signals.webhook_failures.by_type,
    });
  }

  // Migration signals
  if (signalsData.signals.recent_migrations.total > 0) {
    signals.push({
      id: 'sig-migration',
      type: 'migration',
      title: 'Recent migrations',
      description: `${signalsData.signals.recent_migrations.total} migrations in last 7 days`,
      severity: 'medium',
      timestamp: ts,
      metadata: signalsData.signals.recent_migrations.by_script_version,
    });
  }

  // Generated signals from data_generator
  const generated = signalsData.signals.generated ?? [];
  for (const g of generated) {
    const type = g.type as Signal['type'];
    if (['ticket', 'error', 'webhook', 'api', 'checkout', 'migration'].includes(type)) {
      const merchantId = g.merchant_id;
      const rawName = g.merchant_name ?? g.merchant_id;
      signals.push({
        id: g.id,
        type,
        title: g.title,
        description: g.description,
        severity: g.severity as Signal['severity'],
        timestamp: new Date(g.timestamp),
        merchantId,
        merchantName: getMerchantDisplayName(merchantId, rawName) ?? rawName,
        metadata: g.metadata,
      });
    }
  }

  // Ensure we have at least one signal
  if (signals.length === 0) {
    signals.push({
      id: 'sig-none',
      type: 'ticket',
      title: 'No active signals',
      description: 'System is stable. No anomalies detected.',
      severity: 'low',
      timestamp: ts,
    });
  }

  return signals;
}

export function transformHypothesesToRootCauses(
  hypotheses: Hypothesis[],
  affectedCount: number
): RootCause[] {
  return hypotheses.map((h, i) => ({
    id: `rc-${i}`,
    category: BACKEND_TO_FRONTEND_CATEGORY[h.category] ?? 'platform',
    title: h.description.split('.')[0] || h.description,
    description: h.description,
    confidence: h.confidence / 100,
    evidenceCount: h.evidence_for.length + h.evidence_against.length,
    affectedMerchants: affectedCount,
    relatedSignals: [],
  }));
}

export function transformBackendActionToProposed(b: BackendAction): ProposedAction {
  const statusMap = {
    pending_approval: 'pending' as const,
    completed: 'approved' as const,
    rejected: 'rejected' as const,
    ready: 'pending' as const,
  };
  const affectedCount = b.affected_merchant_count ?? 0;
  return {
    id: b.id,
    type: BACKEND_TO_FRONTEND_ACTION_TYPE[b.action_type] ?? 'mitigation',
    title: b.description,
    description: b.description,
    impact: `Affects ${affectedCount || 'investigation'} merchants`,
    riskLevel: BACKEND_RISK_TO_SEVERITY[b.risk_level] ?? 'medium',
    confidence: 1 - b.risk_score / 100,
    requiresApproval: b.approval_required === 1,
    status: statusMap[b.status as keyof typeof statusMap] ?? 'pending',
    reasoning: ['Action generated from investigation analysis'],
    estimatedAffectedMerchants: affectedCount,
    investigationId: b.investigation_id,
    backendActionType: b.action_type,
  };
}

export function transformReasoningChain(hypotheses: Hypothesis[]): ReasoningStep[] {
  return hypotheses.slice(0, 4).map((h, i) => ({
    id: `step-${i}`,
    phase: 'reason' as const,
    description: h.description,
    confidence: h.confidence / 100,
    timestamp: new Date(),
    details: h.evidence_for.join('; '),
  }));
}

export interface MetricsData {
  activeIssues: number;
  autoResolved: number;
  pendingActions: number;
  openTickets: number;
}

export function transformStats(stats: StatsResponse): MetricsData {
  return {
    activeIssues: stats.active_issues,
    autoResolved: stats.auto_resolved_today,
    pendingActions: stats.pending_actions,
    openTickets: stats.open_tickets,
  };
}
