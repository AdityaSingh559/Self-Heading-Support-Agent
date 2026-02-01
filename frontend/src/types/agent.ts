export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type SignalType = 'ticket' | 'error' | 'webhook' | 'api' | 'checkout' | 'migration';
export type AgentPhase = 'observe' | 'reason' | 'decide' | 'act';
export type ActionStatus = 'pending' | 'approved' | 'rejected' | 'executed';

export interface Signal {
  id: string;
  type: SignalType;
  title: string;
  description: string;
  severity: Severity;
  timestamp: Date;
  merchantId?: string;
  merchantName?: string;
  metadata?: Record<string, unknown>;
}

export interface RootCause {
  id: string;
  category: 'migration' | 'platform' | 'documentation' | 'merchant_config';
  title: string;
  description: string;
  confidence: number;
  evidenceCount: number;
  affectedMerchants: number;
  relatedSignals: string[];
}

export interface ProposedAction {
  id: string;
  type: 'support_guidance' | 'proactive_comms' | 'escalation' | 'mitigation' | 'doc_update';
  title: string;
  description: string;
  impact: string;
  riskLevel: Severity;
  confidence: number;
  requiresApproval: boolean;
  status: ActionStatus;
  reasoning: string[];
  estimatedAffectedMerchants: number;
  /** For API approval - set when loaded from backend */
  investigationId?: string;
  backendActionType?: string;
}

export interface AgentState {
  currentPhase: AgentPhase;
  isProcessing: boolean;
  lastUpdated: Date;
  signalsProcessed: number;
  actionsExecuted: number;
  accuracy: number;
}

export interface ReasoningStep {
  id: string;
  phase: AgentPhase;
  description: string;
  confidence: number;
  timestamp: Date;
  details?: string;
}
