import { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  Send, 
  AlertTriangle, 
  Shield, 
  FileEdit, 
  Check, 
  X, 
  ChevronDown, 
  ChevronUp,
  Users,
  Lightbulb
} from 'lucide-react';
import { ProposedAction, Severity } from '@/types/agent';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ActionPanelProps {
  actions: ProposedAction[];
  onApprove: (actionId: string) => void;
  onReject: (actionId: string) => void;
}

const actionIcons = {
  support_guidance: MessageSquare,
  proactive_comms: Send,
  escalation: AlertTriangle,
  mitigation: Shield,
  doc_update: FileEdit,
};

const riskColors: Record<Severity, string> = {
  critical: 'text-critical',
  high: 'text-warning',
  medium: 'text-info',
  low: 'text-success',
};

const riskBgColors: Record<Severity, string> = {
  critical: 'bg-critical/10 border-critical/30',
  high: 'bg-warning/10 border-warning/30',
  medium: 'bg-info/10 border-info/30',
  low: 'bg-success/10 border-success/30',
};

export function ActionPanel({ actions, onApprove, onReject }: ActionPanelProps) {
  const [expandedAction, setExpandedAction] = useState<string | null>(actions[0]?.id || null);
  const panelRef = useRef<HTMLDivElement>(null);

  const toggleExpand = (actionId: string) => {
    setExpandedAction(expandedAction === actionId ? null : actionId);
  };

  // Collapse when clicking outside the panel so the page doesn't feel stuck
  useEffect(() => {
    if (!expandedAction) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setExpandedAction(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [expandedAction]);

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return 'text-success';
    if (confidence >= 0.7) return 'text-info';
    if (confidence >= 0.5) return 'text-warning';
    return 'text-muted-foreground';
  };

  return (
    <div ref={panelRef} className="glass-panel flex flex-col h-full min-h-[280px] min-w-0 flex-1">
      <div className="p-4 border-b border-border shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium text-foreground">Proposed Actions</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Awaiting human approval</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{actions.filter(a => a.status === 'pending').length} pending</span>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-3">
          {actions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <Check className="w-10 h-10 text-success/60 mb-3" />
              <p className="text-sm font-medium text-foreground">No pending actions</p>
              <p className="text-xs text-muted-foreground mt-1">Approved or rejected actions are removed from this list.</p>
            </div>
          ) : (
          <>
          {actions.map((action, index) => {
            const Icon = actionIcons[action.type];
            const isExpanded = expandedAction === action.id;
            return (
            <div
                key={action.id}
                className={cn(
                  "rounded-xl border transition-all duration-300 overflow-hidden animate-fade-in",
                  riskBgColors[action.riskLevel],
                  isExpanded && "ring-1 ring-primary/50"
                )}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div
                  className="p-4 cursor-pointer"
                  onClick={() => toggleExpand(action.id)}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                        "bg-background/50"
                      )}
                    >
                      <Icon className={cn("w-4 h-4", riskColors[action.riskLevel])} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={cn(
                            "severity-badge",
                            action.riskLevel === 'critical' && "severity-critical",
                            action.riskLevel === 'high' && "severity-high",
                            action.riskLevel === 'medium' && "severity-medium",
                            action.riskLevel === 'low' && "severity-low"
                          )}
                        >
                          {action.riskLevel} risk
                        </span>
                        {action.requiresApproval && (
                          <span className="text-xs text-warning font-medium">Needs approval</span>
                        )}
                      </div>
                      <h3 className="text-sm font-medium text-foreground mb-1">{action.title}</h3>
                      <p className="text-xs text-muted-foreground">{action.description}</p>
                    </div>
                    <div className="shrink-0">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 space-y-4 border-t border-border/50 mt-2 animate-fade-in" onClick={(e) => e.stopPropagation()}>
                    <div className="grid grid-cols-2 gap-4 pt-4">
                      <div className="space-y-1">
                        <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Lightbulb className="w-3 h-3" /> Impact
                        </span>
                        <p className="text-sm text-foreground">{action.impact}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Users className="w-3 h-3" /> Affected
                        </span>
                        <p className="text-sm text-foreground">
                          {action.estimatedAffectedMerchants} merchant{action.estimatedAffectedMerchants !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs text-muted-foreground">Agent Reasoning</span>
                      <div className="space-y-1.5">
                        {action.reasoning.map((step, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs">
                            <div className="w-4 h-4 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-medium">
                              {i + 1}
                            </div>
                            <span className="text-muted-foreground">{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Confidence:</span>
                        <span className={cn("text-sm font-mono font-medium", getConfidenceColor(action.confidence))}>
                          {(action.confidence * 100).toFixed(0)}%
                        </span>
                      </div>

                      {action.requiresApproval && action.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              onReject(action.id);
                            }}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <X className="w-4 h-4 mr-1.5" />
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              onApprove(action.id);
                            }}
                            className="bg-success hover:bg-success/90 text-success-foreground"
                          >
                            <Check className="w-4 h-4 mr-1.5" />
                            Approve
                          </Button>
                        </div>
                      )}

                      {action.status === 'approved' && (
                        <span className="text-xs text-success font-medium flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" /> Approved
                        </span>
                      )}
                      {action.status === 'rejected' && (
                        <span className="text-xs text-destructive font-medium flex items-center gap-1.5">
                          <X className="w-3.5 h-3.5" /> Rejected
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
