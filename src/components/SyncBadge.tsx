import React from 'react';
import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react';
import { SyncStatus } from '../types';

interface SyncBadgeProps {
  status: SyncStatus;
  onClick: () => void;
  compact?: boolean;
}

export const SyncBadge: React.FC<SyncBadgeProps> = ({ status, onClick, compact = false }) => {
  const config: Record<
    SyncStatus,
    { label: string; icon: React.ReactNode; cls: string }
  > = {
    synced: {
      label: 'Synced',
      icon: <Cloud className="w-3.5 h-3.5 shrink-0" />,
      cls: 'bg-emeraldAccent/15 text-emeraldAccent border-emeraldAccent/35',
    },
    syncing: {
      label: 'Syncing',
      icon: <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />,
      cls: 'bg-brand/15 text-brand border-brand/35',
    },
    offline: {
      label: 'Offline',
      icon: <CloudOff className="w-3.5 h-3.5 shrink-0" />,
      cls: 'bg-amberAccent/15 text-amberAccent border-amberAccent/35',
    },
    error: {
      label: 'Offline',
      icon: <CloudOff className="w-3.5 h-3.5 shrink-0" />,
      cls: 'bg-coralAccent/15 text-coralAccent border-coralAccent/35',
    },
    local: {
      label: 'Local',
      icon: <HardDrive className="w-3.5 h-3.5 shrink-0" />,
      cls: 'bg-daylight-elevated/80 dark:bg-midnight-elevated/90 text-slate-600 dark:text-slate-300 border-daylight-border dark:border-midnight-border',
    },
  };

  const item = config[status];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Sync status: ${item.label}. Open account settings.`}
      className={`inline-flex items-center gap-1 rounded-full border text-[10.5px] font-semibold transition-all active:scale-95 shrink-0 ${
        compact ? 'h-8 px-2' : 'h-8 px-2.5'
      } ${item.cls}`}
    >
      {item.icon}
      <span className={compact ? 'hidden min-[390px]:inline' : ''}>{item.label}</span>
    </button>
  );
};
