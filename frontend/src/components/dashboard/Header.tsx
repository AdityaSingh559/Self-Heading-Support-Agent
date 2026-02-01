import { Activity } from 'lucide-react';
import { AgentState } from '@/types/agent';
import { NotificationCenter } from './NotificationCenter';
import { SettingsPanel } from './SettingsPanel';
import { BackendStatusIndicator } from './BackendStatusIndicator';
import { Shield } from 'lucide-react';

interface HeaderProps {
  agentState: AgentState;
}

export function Header({ agentState }: HeaderProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <header className="glass-panel-elevated px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            {agentState.isProcessing && (
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-success rounded-full border-2 border-background animate-pulse" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">SupportAI Agent</h1>
            <p className="text-xs text-muted-foreground">Self-Healing Support Layer</p>
          </div>
        </div>

        <div className="h-8 w-px bg-border mx-2" />

        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-success" />
          <span className="text-sm text-muted-foreground">
            Last updated: <span className="text-foreground font-mono">{formatTime(agentState.lastUpdated)}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Signals:</span>
            <span className="font-mono font-medium text-foreground">{agentState.signalsProcessed.toLocaleString()}</span>
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Actions:</span>
            <span className="font-mono font-medium text-foreground">{agentState.actionsExecuted}</span>
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Accuracy:</span>
            <span className="font-mono font-medium text-success">{(agentState.accuracy * 100).toFixed(1)}%</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <BackendStatusIndicator />
          <NotificationCenter />
          <SettingsPanel />
        </div>
      </div>
    </header>
  );
}
