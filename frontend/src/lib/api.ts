/**
 * API client for Self-Healing Support Agent backend
 */

const API_BASE = '/api';

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(error.detail || `API error: ${response.status}`);
  }

  return response.json();
}

// API response types (backend schema)
export interface StatsResponse {
  active_issues: number;
  pending_actions: number;
  auto_resolved_today: number;
  open_tickets: number;
  agent_health: string;
  uptime: number;
}

export interface SignalsResponse {
  signals: {
    tickets: {
      total: number;
      by_category: Record<string, number>;
      critical_count: number;
      checkout_spike?: boolean;
      checkout_count_30min?: number;
    };
    api_errors: {
      total: number;
      by_endpoint: Record<string, number>;
    };
    recent_migrations: {
      total: number;
      by_script_version: Record<string, number>;
    };
    webhook_failures: {
      total: number;
      by_type: Record<string, number>;
    };
    /** Generated random signals from data_generator */
    generated?: Array<{
      id: string;
      type: string;
      title: string;
      description: string;
      severity: string;
      timestamp: string;
      merchant_id: string;
      merchant_name?: string;
      metadata?: Record<string, unknown>;
    }>;
  };
  requires_investigation: boolean;
  timestamp: string;
}

export interface Hypothesis {
  category: string;
  description: string;
  likelihood: number;
  evidence_for: string[];
  evidence_against: string[];
  confidence: number;
  selected?: boolean;
}

export interface Investigation {
  id: string;
  root_cause_category: string;
  confidence: number;
  affected_merchant_count: number;
  status: string;
  reasoning_chain: Hypothesis[];
  proposed_actions: unknown[];
  created_at: string;
  updated_at: string;
  actions?: BackendAction[];
}

export interface BackendAction {
  id: string;
  investigation_id: string;
  action_type: string;
  description: string;
  risk_level: string;
  risk_score: number;
  status: string;
  approval_required: number;
  approval_level?: string;
  executed_at?: string;
  result?: string;
  /** From JOIN with investigations */
  affected_merchant_count?: number;
}

// API functions
export const api = {
  getStats: () => fetchApi<StatsResponse>('/stats'),
  getSignals: () => fetchApi<SignalsResponse>('/signals'),
  getInvestigations: () => fetchApi<Investigation[]>('/investigations'),
  getInvestigation: (id: string) => fetchApi<Investigation>(`/investigations/${id}`),
  getActions: (status?: string) =>
    fetchApi<BackendAction[]>(status ? `/actions?status=${status}` : '/actions'),
  investigate: () => fetchApi<Investigation | { message: string; signals: unknown }>('/investigate', { method: 'POST' }),
  approveAction: (investigationId: string, actionType: string, approved: boolean) =>
    fetchApi<{ success: boolean; approved: boolean }>('/actions/approve', {
      method: 'POST',
      body: JSON.stringify({
        investigation_id: investigationId,
        action_type: actionType,
        approved,
      }),
    }),
};
