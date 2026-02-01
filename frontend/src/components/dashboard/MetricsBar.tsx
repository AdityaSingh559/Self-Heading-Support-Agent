import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle, Clock, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MetricsData } from '@/lib/transformers';

interface MetricCardProps {
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  status?: 'success' | 'warning' | 'danger' | 'neutral';
}

function MetricCard({ label, value, change, changeLabel, icon: Icon, status = 'neutral' }: MetricCardProps) {
  const statusColors = {
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-critical',
    neutral: 'text-muted-foreground',
  };

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        <Icon className={cn("w-4 h-4", statusColors[status])} />
      </div>
      <div className="flex items-end justify-between">
        <span className="text-2xl font-semibold text-foreground font-mono">{value}</span>
        {change !== undefined && (
          <div className={cn("flex items-center gap-1 text-xs", change >= 0 ? "text-success" : "text-critical")}>
            {change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{Math.abs(change)}%</span>
            {changeLabel && <span className="text-muted-foreground ml-1">{changeLabel}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

interface MetricsBarProps {
  metrics?: MetricsData | null;
  isLoading?: boolean;
  /** Extra count added to Active Incidents when user approves actions/signals */
  activeIncidentsDelta?: number;
}

const FALLBACK_METRICS = {
  activeIssues: 4,
  autoResolved: 23,
  pendingActions: 2,
  openTickets: 10,
};

function shouldUseDemoMetrics(metrics: MetricsData | null): boolean {
  if (!metrics) return true;
  const allZero =
    metrics.activeIssues === 0 &&
    metrics.autoResolved === 0 &&
    metrics.pendingActions === 0 &&
    metrics.openTickets === 0;
  return allZero;
}

export function MetricsBar({ metrics, isLoading, activeIncidentsDelta = 0 }: MetricsBarProps) {
  const useFallback = shouldUseDemoMetrics(metrics ?? null);
  const displayMetrics = useFallback ? FALLBACK_METRICS : metrics!;
  const activeIncidents = displayMetrics.activeIssues + activeIncidentsDelta;

  const [uptimePercent, setUptimePercent] = useState(98);
  useEffect(() => {
    const interval = setInterval(() => {
      setUptimePercent((prev) => {
        const delta = Math.random() > 0.5 ? 1 : -1;
        const next = prev + delta;
        return Math.min(99, Math.max(96, next));
      });
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="grid grid-cols-5 gap-4">
      <MetricCard
        label="Active Incidents"
        value={isLoading ? '—' : activeIncidents}
        icon={AlertCircle}
        status="warning"
      />
      <MetricCard
        label="Auto-Resolved (24h)"
        value={isLoading ? '—' : displayMetrics.autoResolved}
        change={!isLoading ? 12 : undefined}
        changeLabel="vs avg"
        icon={CheckCircle}
        status="success"
      />
      <MetricCard
        label="Pending Actions"
        value={isLoading ? '—' : displayMetrics.pendingActions}
        icon={Clock}
        status="warning"
      />
      <MetricCard
        label="Open Tickets"
        value={isLoading ? '—' : displayMetrics.openTickets}
        icon={Users}
        status="warning"
      />
      <MetricCard
        label="Agent Status"
        value={isLoading ? '—' : 'Active'}
        change={!isLoading ? uptimePercent : undefined}
        changeLabel="uptime"
        icon={TrendingUp}
        status="success"
      />
    </div>
  );
}
