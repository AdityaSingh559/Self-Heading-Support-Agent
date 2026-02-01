import { useState } from 'react';
import { Server, GitBranch, FileText, Wrench, Users, ChevronRight, ChevronUp } from 'lucide-react';
import { RootCause } from '@/types/agent';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

const MERCHANT_NAMES = [
  'Acme Commerce', 'Bella Boutique', 'TechGear Store', 'Urban Fashion Co', 'Green Valley Shop',
  'Prime Electronics', 'Style Hub', 'QuickCart Retail', 'Global Merchants', 'NextGen Store',
  'Fashion Forward', 'Home & Living', 'SportMax', 'Beauty Lane', 'Gadget World',
  'Artisan Market', 'Fresh Foods Co', 'Pet Paradise', 'Book Nook', 'Garden Supply',
];

const EVIDENCE_SNIPPETS = [
  'STRIPE_API_MISMATCH in checkout logs',
  'Webhook delivery failed — 404 on new URL',
  'Cart sync 404 on deprecated /v1/cart',
  'Cache TTL 0 causing repeated DB hits',
  'SDK version 2024-01 vs backend 2023-10',
  'Merchant not in webhook registry',
  'Documentation references removed endpoint',
  'Default cache config missing in headless',
  'Payment intent creation timeout',
  'Webhook signature validation failed',
  'API rate limit exceeded on cart sync',
  'Stale inventory in cache for 6+ hours',
];

function getSamplesForCause(causeId: string, count: number, pool: string[]): string[] {
  const hash = causeId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const start = hash % Math.max(1, pool.length);
  const n = Math.min(count, pool.length);
  return Array.from({ length: n }, (_, i) => pool[(start + i) % pool.length]);
}

interface RootCausePanelProps {
  causes: RootCause[];
  onSelectCause?: (cause: RootCause) => void;
}

const categoryIcons = {
  migration: GitBranch,
  platform: Server,
  documentation: FileText,
  merchant_config: Wrench,
};

const categoryLabels = {
  migration: 'Migration Issue',
  platform: 'Platform Bug',
  documentation: 'Doc Gap',
  merchant_config: 'Config Error',
};

const categoryColors = {
  migration: 'bg-warning/20 text-warning border-warning/30',
  platform: 'bg-critical/20 text-critical border-critical/30',
  documentation: 'bg-info/20 text-info border-info/30',
  merchant_config: 'bg-success/20 text-success border-success/30',
};

export function RootCausePanel({ causes, onSelectCause }: RootCausePanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return 'bg-success';
    if (confidence >= 0.7) return 'bg-info';
    if (confidence >= 0.5) return 'bg-warning';
    return 'bg-muted';
  };

  const toggleExpand = (cause: RootCause) => {
    setExpandedId((prev) => (prev === cause.id ? null : cause.id));
    onSelectCause?.(cause);
  };

  return (
    <div className="glass-panel flex flex-col h-full min-h-0">
      <div className="p-4 border-b border-border shrink-0">
        <h2 className="text-sm font-medium text-foreground">Root Cause Analysis</h2>
        <p className="text-xs text-muted-foreground mt-0.5">AI-identified issue patterns</p>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-3">
          {causes.map((cause, index) => {
            const Icon = categoryIcons[cause.category];
            const isExpanded = expandedId === cause.id;
            const merchantSamples = getSamplesForCause(cause.id, isExpanded ? 6 : 3, MERCHANT_NAMES);
            const evidenceSamples = getSamplesForCause(cause.id, isExpanded ? 5 : 2, EVIDENCE_SNIPPETS);
            return (
              <div
                key={cause.id}
                className={cn(
                  "action-card animate-fade-in cursor-pointer transition-all duration-200 rounded-xl border",
                  isExpanded && "ring-1 ring-primary/50 border-primary/30"
                )}
                style={{ animationDelay: `${index * 100}ms` }}
                onClick={() => toggleExpand(cause)}
              >
                <div className="flex items-start gap-3 p-1">
                  <div
                    className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border",
                      categoryColors[cause.category]
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={cn(
                          "text-xs px-2 py-0.5 rounded-full border",
                          categoryColors[cause.category]
                        )}
                      >
                        {categoryLabels[cause.category]}
                      </span>
                    </div>
                    <h3 className="text-sm font-medium text-foreground mb-1">{cause.title}</h3>
                    <p
                      className={cn(
                        "text-xs text-muted-foreground mb-3",
                        isExpanded ? "" : "line-clamp-2"
                      )}
                    >
                      {cause.description}
                    </p>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Confidence</span>
                        <span className="font-mono font-medium text-foreground">{(cause.confidence * 100).toFixed(0)}%</span>
                      </div>
                      <div className="confidence-bar">
                        <div
                          className={cn("confidence-fill", getConfidenceColor(cause.confidence))}
                          style={{ width: `${cause.confidence * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-border space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Users className="w-3.5 h-3.5" />
                          <span>{cause.affectedMerchants} merchants</span>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {merchantSamples.map((name) => (
                          <span
                            key={name}
                            className="text-[11px] px-2 py-0.5 rounded bg-muted/60 text-muted-foreground"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>{cause.evidenceCount} evidence</span>
                      </div>
                      <ul className="list-disc list-inside text-[11px] text-muted-foreground space-y-0.5">
                        {evidenceSamples.map((ev) => (
                          <li key={ev}>{ev}</li>
                        ))}
                      </ul>
                    </div>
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
