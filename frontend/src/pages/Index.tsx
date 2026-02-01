import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/dashboard/Header';
import { AgentLoopVisualizer } from '@/components/dashboard/AgentLoopVisualizer';
import { SignalFeed } from '@/components/dashboard/SignalFeed';
import { RootCausePanel } from '@/components/dashboard/RootCausePanel';
import { ActionPanel } from '@/components/dashboard/ActionPanel';
import { MetricsBar } from '@/components/dashboard/MetricsBar';
import { ExplainabilityModal } from '@/components/dashboard/ExplainabilityModal';
import { mockAgentState, mockReasoningSteps, mockSignals, mockRootCauses, mockActions, isHighRisk } from '@/data/mockData';
import { api } from '@/lib/api';
import {
  transformSignals,
  transformHypothesesToRootCauses,
  transformBackendActionToProposed,
  transformReasoningChain,
  transformStats,
} from '@/lib/transformers';
import type { ProposedAction, AgentPhase } from '@/types/agent';
import { toast } from 'sonner';

const Index = () => {
  const queryClient = useQueryClient();
  const [agentState, setAgentState] = useState(mockAgentState);
  const [selectedAction, setSelectedAction] = useState<ProposedAction | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // When user approves/rejects a mock action, remove only that one from the list
  const [dismissedMockActionIds, setDismissedMockActionIds] = useState<Set<string>>(new Set());
  // Increment Active Incidents when user approves (so the metric reflects engagement)
  const [activeIncidentsDelta, setActiveIncidentsDelta] = useState(0);
  // Rotate proposed actions (mock) every 30s; always show 2 high-risk
  const [proposalCycleIndex, setProposalCycleIndex] = useState(0);

  // Fetch data from API
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: api.getStats,
    refetchInterval: 30000,
  });

  const { data: signalsData, isLoading: signalsLoading } = useQuery({
    queryKey: ['signals'],
    queryFn: api.getSignals,
    refetchInterval: 15000,
  });

  const { data: investigations, isLoading: investigationsLoading } = useQuery({
    queryKey: ['investigations'],
    queryFn: api.getInvestigations,
    refetchInterval: 20000,
  });

  const { data: backendActions, refetch: refetchActions } = useQuery({
    queryKey: ['actions'],
    queryFn: () => api.getActions('pending_approval'),
    refetchInterval: 15000,
  });

  const approveMutation = useMutation({
    mutationFn: ({
      investigationId,
      actionType,
      approved,
    }: {
      investigationId: string;
      actionType: string;
      approved: boolean;
    }) => api.approveAction(investigationId, actionType, approved),
    onSuccess: (_, variables) => {
      toast.success(
        variables.approved ? 'Action approved and executed' : 'Action rejected',
        { description: 'Changes have been saved.' }
      );
      queryClient.invalidateQueries({ queryKey: ['actions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      refetchActions();
    },
    onError: (error: Error) => {
      toast.error('Failed to process action', { description: error.message });
    },
  });

  // Transform API data
  const signals = signalsData ? transformSignals(signalsData) : mockSignals;
  const latestInvestigation = investigations?.[0];
  const rootCauses = latestInvestigation?.reasoning_chain?.length
    ? transformHypothesesToRootCauses(
        latestInvestigation.reasoning_chain,
        latestInvestigation.affected_merchant_count ?? 0
      )
    : mockRootCauses;
  const reasoningSteps = latestInvestigation?.reasoning_chain?.length
    ? transformReasoningChain(latestInvestigation.reasoning_chain)
    : mockReasoningSteps;
  // Show API pending actions when we have any; otherwise show mock (rotating every 30s, always 2 high-risk)
  const apiActions: ProposedAction[] =
    Array.isArray(backendActions) && backendActions.length > 0
      ? backendActions.map(transformBackendActionToProposed)
      : [];
  const highRiskPool = mockActions.filter(isHighRisk);
  const otherPool = mockActions.filter((a) => !isHighRisk(a));
  const twoHighRisk =
    highRiskPool.length >= 2 ? highRiskPool.slice(0, 2) : [...highRiskPool, ...highRiskPool].slice(0, 2);
  const cycle = proposalCycleIndex;
  const threeOthers = [
    otherPool[cycle % otherPool.length],
    otherPool[(cycle + 1) % otherPool.length],
    otherPool[(cycle + 2) % otherPool.length],
  ].filter(Boolean);
  const displayedMockActions: ProposedAction[] = [...twoHighRisk, ...threeOthers].map((a, i) => ({
    ...a,
    id: `${a.id}-c${cycle}-${i}`,
  }));
  const mockActionsFiltered = displayedMockActions.filter((a) => !dismissedMockActionIds.has(a.id));
  const actions: ProposedAction[] = apiActions.length > 0 ? apiActions : mockActionsFiltered;

  const metricsData = stats ? transformStats(stats) : null;

  // Update agent state from API stats
  useEffect(() => {
    if (stats) {
      setAgentState(prev => ({
        ...prev,
        signalsProcessed: stats.open_tickets + stats.active_issues * 10,
        actionsExecuted: stats.auto_resolved_today,
      }));
    }
  }, [stats]);

  // Simulate agent phase cycling
  useEffect(() => {
    const phases: AgentPhase[] = ['observe', 'reason', 'decide', 'act'];
    let currentIndex = phases.indexOf(agentState.currentPhase);

    const interval = setInterval(() => {
      currentIndex = (currentIndex + 1) % phases.length;
      setAgentState(prev => ({
        ...prev,
        currentPhase: phases[currentIndex],
        lastUpdated: new Date(),
        signalsProcessed: prev.signalsProcessed + Math.floor(Math.random() * 3),
      }));
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Rotate proposed section every 30s when using mock actions (always 2 high-risk)
  useEffect(() => {
    const interval = setInterval(() => setProposalCycleIndex((prev) => prev + 1), 30_000);
    return () => clearInterval(interval);
  }, []);

  const handleApprove = (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    if (!action) return;
    setActiveIncidentsDelta((prev) => prev + 1);
    if (action.investigationId && action.backendActionType) {
      approveMutation.mutate({
        investigationId: action.investigationId,
        actionType: action.backendActionType,
        approved: true,
      });
    } else {
      setDismissedMockActionIds((prev) => new Set(prev).add(actionId));
      toast.success('Action approved', { description: action.title });
    }
  };

  const handleReject = (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    if (!action) return;
    if (action.investigationId && action.backendActionType) {
      approveMutation.mutate({
        investigationId: action.investigationId,
        actionType: action.backendActionType,
        approved: false,
      });
    } else {
      setDismissedMockActionIds((prev) => new Set(prev).add(actionId));
      toast.info('Action rejected', { description: action.title });
    }
  };

  const isLoading = statsLoading && signalsLoading && investigationsLoading;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header agentState={agentState} />

      <main className="flex-1 p-6 space-y-6 overflow-x-hidden overflow-y-auto">
        <MetricsBar metrics={metricsData} isLoading={isLoading} activeIncidentsDelta={activeIncidentsDelta} />

        <AgentLoopVisualizer
          currentPhase={agentState.currentPhase}
          reasoningSteps={reasoningSteps}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 min-h-[400px]">
          <SignalFeed signals={signals} />
          <RootCausePanel causes={rootCauses} />
          <div className="min-h-[320px] min-w-0 h-full flex flex-col">
            <ActionPanel
              actions={actions}
              onApprove={handleApprove}
              onReject={handleReject}
            />
          </div>
        </div>
      </main>

      <ExplainabilityModal
        action={selectedAction}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default Index;
