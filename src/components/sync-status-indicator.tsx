
'use client';

import { useSyncStatus } from '@/contexts/sync-status-context';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { CheckCircle, Loader2, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export const SyncStatusIndicator = () => {
  const { status, pendingWrites } = useSyncStatus();

  const getStatusInfo = () => {
    switch (status) {
      case 'synced':
        return {
          Icon: CheckCircle,
          color: 'text-green-500',
          tooltip: 'All data is synced with the cloud.',
          animate: false,
        };
      case 'pending':
        return {
          Icon: Loader2,
          color: 'text-yellow-500',
          tooltip: `Syncing ${pendingWrites} change(s)...`,
          animate: true,
        };
      case 'offline':
        return {
          Icon: WifiOff,
          color: 'text-red-500',
          tooltip: `You are offline. ${pendingWrites} change(s) saved locally.`,
          animate: false,
        };
      default:
        return {
            Icon: WifiOff,
            color: 'text-muted-foreground',
            tooltip: 'Checking connection...',
            animate: false,
        }
    }
  };

  const { Icon, color, tooltip, animate } = getStatusInfo();

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center justify-center h-8 w-8">
            <Icon className={cn('h-5 w-5', color, { 'animate-spin': animate })} />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
