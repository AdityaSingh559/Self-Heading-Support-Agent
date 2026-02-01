import { X, Brain, AlertTriangle, CheckCircle, Info, ChevronRight } from 'lucide-react';
import { ProposedAction } from '@/types/agent';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ExplainabilityModalProps {
  action: ProposedAction | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ExplainabilityModal({ action, isOpen, onClose }: ExplainabilityModalProps) {
  if (!action) return null;

  const confidenceLevel = action.confidence >= 0.9 ? 'high' : action.confidence >= 0.7 ? 'medium' : 'low';
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl glass-panel-elevated border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-lg">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            Agent Explainability
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Action Summary */}
          <div className="p-4 rounded-xl bg-secondary/50 border border-border">
            <h3 className="text-sm font-medium text-foreground mb-2">{action.title}</h3>
            <p className="text-sm text-muted-foreground">{action.description}</p>
          </div>

          {/* Confidence Assessment */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Info className="w-4 h-4 text-info" />
              Confidence Assessment
            </h4>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <div className={cn(
                  "text-2xl font-bold font-mono",
                  confidenceLevel === 'high' && "text-success",
                  confidenceLevel === 'medium' && "text-warning",
                  confidenceLevel === 'low' && "text-critical"
                )}>
                  {(action.confidence * 100).toFixed(0)}%
                </div>
                <span className="text-xs text-muted-foreground">Overall Confidence</span>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <div className="text-2xl font-bold font-mono text-foreground">
                  {action.estimatedAffectedMerchants}
                </div>
                <span className="text-xs text-muted-foreground">Estimated Impact</span>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <div className={cn(
                  "text-2xl font-bold font-mono capitalize",
                  action.riskLevel === 'critical' && "text-critical",
                  action.riskLevel === 'high' && "text-warning",
                  action.riskLevel === 'medium' && "text-info",
                  action.riskLevel === 'low' && "text-success"
                )}>
                  {action.riskLevel}
                </div>
                <span className="text-xs text-muted-foreground">Risk Level</span>
              </div>
            </div>
          </div>

          {/* Reasoning Chain */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Brain className="w-4 h-4 text-primary" />
              Reasoning Chain
            </h4>
            <div className="space-y-2">
              {action.reasoning.map((step, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                  <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0 text-xs font-medium">
                    {index + 1}
                  </div>
                  <p className="text-sm text-foreground">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Assumptions & Limitations */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" />
                Assumptions
              </h4>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-1 shrink-0" />
                  Error patterns are representative of root cause
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-1 shrink-0" />
                  Historical data correlations hold true
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-1 shrink-0" />
                  Staging tests are predictive of production
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-success" />
                Safeguards
              </h4>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-1 shrink-0" />
                  Rollback available within 5 minutes
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-1 shrink-0" />
                  High-value merchants flagged for review
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-1 shrink-0" />
                  Automatic pause on error rate spike
                </li>
              </ul>
            </div>
          </div>

          {/* Ethical Boundaries */}
          <div className="p-4 rounded-xl border border-warning/30 bg-warning/5">
            <h4 className="text-sm font-medium text-warning flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4" />
              Ethical Boundaries
            </h4>
            <p className="text-sm text-muted-foreground">
              This action involves live checkout systems. The agent will not execute without human approval 
              due to potential financial impact. All changes are logged and auditable.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="default">
            View Full Audit Log
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
