import { AlertTriangle, Webhook, ShoppingCart, Code, FileText, ArrowRightLeft, Clock, Store } from 'lucide-react';
import { Signal, SignalType, Severity } from '@/types/agent';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getMerchantDisplayName } from '@/lib/merchant-display';

interface SignalFeedProps {
  signals: Signal[];
  onSelectSignal?: (signal: Signal) => void;
}

const signalIcons: Record<SignalType, React.ComponentType<{ className?: string }>> = {
  ticket: FileText,
  error: AlertTriangle,
  webhook: Webhook,
  api: Code,
  checkout: ShoppingCart,
  migration: ArrowRightLeft,
};

const severityColors: Record<Severity, string> = {
  critical: 'border-l-critical',
  high: 'border-l-warning',
  medium: 'border-l-info',
  low: 'border-l-success',
};

export function SignalFeed({ signals, onSelectSignal }: SignalFeedProps) {
  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    return `${Math.floor(diff / 60)}h ago`;
  };

  return (
    <div className="glass-panel flex flex-col h-full">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div>
          <h2 className="text-sm font-medium text-foreground">Live Signal Feed</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Real-time system events</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="status-indicator status-indicator-success" />
          <span className="text-xs text-muted-foreground">Streaming</span>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-2">
          {signals.map((signal, index) => {
            const Icon = signalIcons[signal.type];
            return (
              <div
                key={signal.id}
                className={cn(
                  "p-3 rounded-lg bg-secondary/50 border-l-2 cursor-pointer hover:bg-secondary/80 transition-all duration-200 animate-slide-up",
                  severityColors[signal.severity]
                )}
                style={{ animationDelay: `${index * 50}ms` }}
                onClick={() => onSelectSignal?.(signal)}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                      signal.severity === 'critical' && "bg-critical/20 text-critical",
                      signal.severity === 'high' && "bg-warning/20 text-warning",
                      signal.severity === 'medium' && "bg-info/20 text-info",
                      signal.severity === 'low' && "bg-success/20 text-success"
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={cn(
                          "severity-badge",
                          signal.severity === 'critical' && "severity-critical",
                          signal.severity === 'high' && "severity-high",
                          signal.severity === 'medium' && "severity-medium",
                          signal.severity === 'low' && "severity-low"
                        )}
                      >
                        {signal.severity}
                      </span>
                      <span className="text-xs text-muted-foreground capitalize">{signal.type}</span>
                    </div>
                    <h3 className="text-sm font-medium text-foreground mb-1 truncate">{signal.title}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">{signal.description}</p>
                    {(signal.merchantId || signal.merchantName) && (
                      <div className="flex items-center gap-2 mt-1.5 text-xs">
                        <Store className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="font-medium text-foreground">
                          {getMerchantDisplayName(signal.merchantId, signal.merchantName) ?? '—'}
                        </span>
                        {signal.merchantId && (
                          <span className="text-muted-foreground font-mono">({signal.merchantId})</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                    <Clock className="w-3 h-3" />
                    {formatTimestamp(signal.timestamp)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
