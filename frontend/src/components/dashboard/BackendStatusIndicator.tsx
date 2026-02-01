import { useQuery } from '@tanstack/react-query';
import { CheckCircle, XCircle } from 'lucide-react';
import { api } from '@/lib/api';

export function BackendStatusIndicator() {
  const { isLoading, isError } = useQuery({
    queryKey: ['backend-health'],
    queryFn: api.getStats,
    refetchInterval: 10000, // Check every 10 seconds
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted/80 text-muted-foreground">
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">Connecting...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-destructive/15 text-destructive border border-destructive/30">
        <XCircle className="w-4 h-4 shrink-0" />
        <span className="text-sm font-medium">Backend Disconnected</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-success text-success-foreground shadow-sm">
      <CheckCircle className="w-4 h-4 shrink-0" />
      <span className="text-sm font-medium">Backend Connected</span>
    </div>
  );
}
