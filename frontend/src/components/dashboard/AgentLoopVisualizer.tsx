import { useState, useEffect, useMemo, useRef } from 'react';
import { Eye, Brain, Scale, Zap, ArrowRight } from 'lucide-react';
import { AgentPhase, ReasoningStep } from '@/types/agent';
import { cn } from '@/lib/utils';

const LIVE_STEP_TEMPLATES: { description: string; details: string; phase: AgentPhase }[] = [
  { description: 'Ingested new signals from monitoring systems', details: 'Sources: Error logs, Support tickets, Webhook failures, Migration tracker', phase: 'observe' },
  { description: 'Detected correlation between checkout failures and Stripe integration', details: 'Merchants showing identical error pattern', phase: 'observe' },
  { description: 'Pattern analysis updated for last interval', details: 'Signal aggregation cycle completed', phase: 'reason' },
  { description: 'Checking webhook delivery status across endpoints', details: 'Delivery rates within expected range', phase: 'observe' },
  { description: 'Cross-referencing ticket spike with migration batch', details: 'Temporal correlation with recent deployments', phase: 'reason' },
  { description: 'Signal aggregation cycle completed', details: 'No new anomalies above threshold', phase: 'observe' },
  { description: 'Evaluating root cause hypotheses against evidence', details: 'Confidence scores updated', phase: 'reason' },
  { description: 'Scanning API error logs for recurring patterns', details: 'Rate limit and timeout patterns identified', phase: 'observe' },
  { description: 'Validating webhook payloads against schema', details: 'All endpoints responding within SLA', phase: 'observe' },
  { description: 'Matching error signatures to known root causes', details: 'Stripe API version mismatch flagged', phase: 'reason' },
  { description: 'Aggregating signals from last 5 minutes', details: 'Checkout and API errors correlated', phase: 'observe' },
  { description: 'Prioritizing hypotheses by impact score', details: 'Platform regression ranked highest', phase: 'reason' },
];

interface AgentLoopVisualizerProps {
  currentPhase: AgentPhase;
  reasoningSteps: ReasoningStep[];
}

const phases: { id: AgentPhase; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'observe', label: 'Observe', icon: Eye },
  { id: 'reason', label: 'Reason', icon: Brain },
  { id: 'decide', label: 'Decide', icon: Scale },
  { id: 'act', label: 'Act', icon: Zap },
];

function buildLoopPool(): ReasoningStep[] {
  return LIVE_STEP_TEMPLATES.flatMap((template, i) => {
    const n = 4 + (i % 9);
    const confidence = 0.82 + (i % 18) / 100;
    const description = template.description.replace(/\bnew\b/i, () => `${n}`);
    const detailsNum = 5 + (i % 45);
    const details = template.details.replace(/\d+/g, () => String(detailsNum));
    return [
      {
        id: `loop-${i}-a`,
        phase: template.phase,
        description,
        details: details !== template.details ? details : template.details,
        confidence,
        timestamp: new Date(Date.now() - (LIVE_STEP_TEMPLATES.length - i) * 60000),
      },
    ];
  });
}

const REASONING_LOOP_POOL = buildLoopPool();
const POOL_SIZE = REASONING_LOOP_POOL.length;
const VISIBLE_COUNT = 6;

export function AgentLoopVisualizer({ currentPhase, reasoningSteps }: AgentLoopVisualizerProps) {
  const currentPhaseIndex = phases.findIndex(p => p.id === currentPhase);
  const [loopIndex, setLoopIndex] = useState(0);

  // Advance the visible window every 3–4s so the chain runs in a loop
  useEffect(() => {
    const interval = setInterval(() => {
      setLoopIndex((prev) => (prev + 1) % POOL_SIZE);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  // Visible steps = current window into the loop pool (wraps around)
  const displayedSteps = useMemo(() => {
    const fromPool: ReasoningStep[] = [];
    for (let i = 0; i < VISIBLE_COUNT; i++) {
      const idx = (loopIndex + i) % POOL_SIZE;
      fromPool.push({ ...REASONING_LOOP_POOL[idx], id: `${REASONING_LOOP_POOL[idx].id}-${loopIndex}-${i}` });
    }
    return fromPool;
  }, [loopIndex]);

  return (
    <div className="glass-panel p-6">
      <h2 className="text-sm font-medium text-muted-foreground mb-4">Agent Loop</h2>
      
      <div className="flex items-center justify-between mb-6">
        {phases.map((phase, index) => {
          const Icon = phase.icon;
          const isActive = phase.id === currentPhase;
          const isPast = index < currentPhaseIndex;
          
          return (
            <div key={phase.id} className="flex items-center">
              <div
                className={cn(
                  "agent-loop-step",
                  isActive && "active"
                )}
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300",
                    isActive && "bg-primary text-primary-foreground shadow-lg",
                    isPast && "bg-success/20 text-success",
                    !isActive && !isPast && "bg-muted text-muted-foreground"
                  )}
                >
                  {isActive && (
                    <div className="absolute inset-0 rounded-lg animate-pulse-glow" />
                  )}
                  <Icon className="w-5 h-5 relative z-10" />
                </div>
                <div>
                  <span
                    className={cn(
                      "text-sm font-medium",
                      isActive && "text-primary",
                      isPast && "text-success",
                      !isActive && !isPast && "text-muted-foreground"
                    )}
                  >
                    {phase.label}
                  </span>
                  {isActive && (
                    <p className="text-xs text-muted-foreground">Processing...</p>
                  )}
                </div>
              </div>
              {index < phases.length - 1 && (
                <ArrowRight
                  className={cn(
                    "w-5 h-5 mx-2",
                    index < currentPhaseIndex ? "text-success" : "text-muted"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-border pt-4">
        <h3 className="text-xs font-medium text-muted-foreground mb-3">Live Reasoning Chain</h3>
        <div className="space-y-2 max-h-32 overflow-y-auto scrollbar-thin">
          {displayedSteps.map((step, index) => (
            <div
              key={step.id}
              className={cn(
                "flex items-start gap-3 p-2 rounded-lg animate-fade-in",
                index === displayedSteps.length - 1 && "bg-primary/5"
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div
                className={cn(
                  "w-1.5 h-1.5 rounded-full mt-2",
                  step.phase === 'observe' && "bg-info",
                  step.phase === 'reason' && "bg-primary",
                  step.phase === 'decide' && "bg-warning",
                  step.phase === 'act' && "bg-success"
                )}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">{step.description}</p>
                {step.details && (
                  <p className="text-xs text-muted-foreground mt-0.5 font-mono">{step.details}</p>
                )}
              </div>
              <span className="text-xs text-muted-foreground font-mono shrink-0">
                {(step.confidence * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
