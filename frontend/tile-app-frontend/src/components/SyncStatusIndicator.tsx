import React, { useState, useEffect } from 'react';
import { offlineManager } from '../offlineManager';
import type { SyncStatus } from '../offlineDB';

interface SyncStatusIndicatorProps {
  className?: string;
}

const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({ className = '' }) => {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    lastSync: 0,
    pendingActions: 0,
    isOnline: navigator.onLine,
    isSyncing: false,
    needsSync: false
  });

  const [showDetails, setShowDetails] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ used: number; available: number } | null>(null);

  useEffect(() => {
    // Subscribe to sync status changes
    const unsubscribe = offlineManager.onSyncStatusChange(setSyncStatus);
    
    // Get storage info
    offlineManager.getStorageInfo().then(setStorageInfo);
    
    return unsubscribe;
  }, []);

  const formatLastSync = (timestamp: number) => {
    if (timestamp === 0) return 'Never';
    
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    
    return new Date(timestamp).toLocaleDateString();
  };

  const formatStorage = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)}MB`;
  };

  const getStatusColor = () => {
    if (syncStatus.isSyncing) return 'text-blue-400';
    if (!syncStatus.isOnline) return 'text-red-400';
    if (syncStatus.pendingActions > 0) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getStatusIcon = () => {
    if (syncStatus.isSyncing) {
      return (
        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      );
    }
    
    if (!syncStatus.isOnline) {
      return (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-12.728 12.728m0 0L5.636 18.364M5.636 5.636l12.728 12.728" />
        </svg>
      );
    }
    
    if (syncStatus.pendingActions > 0) {
      return (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      );
    }
    
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    );
  };

  const getStatusText = () => {
    if (syncStatus.isSyncing) return 'Syncing...';
    if (!syncStatus.isOnline) return 'Offline';
    if (syncStatus.pendingActions > 0) return `${syncStatus.pendingActions} pending`;
    return 'Synced';
  };

  const handleManualSync = async () => {
    if (syncStatus.isOnline && !syncStatus.isSyncing) {
      try {
        await offlineManager.forceSync();
      } catch (error) {
        console.error('Manual sync failed:', error);
      }
    }
  };

  return (
    <div className={`relative ${className}`}>
      {/* Main status indicator */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors
          bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 hover:bg-slate-700/50 ${getStatusColor()}`}
      >
        {getStatusIcon()}
        <span>{getStatusText()}</span>
      </button>

      {/* Detailed status panel */}
      {showDetails && (
        <div className="absolute top-full mt-2 right-0 bg-slate-800/95 backdrop-blur-sm border border-slate-700/50 rounded-lg p-4 min-w-64 z-50">
          <div className="space-y-3">
            {/* Connection status */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300">Connection</span>
              <span className={`text-sm font-medium ${syncStatus.isOnline ? 'text-green-400' : 'text-red-400'}`}>
                {syncStatus.isOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            {/* Last sync */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300">Last sync</span>
              <span className="text-sm text-slate-100">
                {formatLastSync(syncStatus.lastSync)}
              </span>
            </div>

            {/* Pending actions */}
            {syncStatus.pendingActions > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-300">Pending changes</span>
                <span className="text-sm text-yellow-400 font-medium">
                  {syncStatus.pendingActions}
                </span>
              </div>
            )}

            {/* Storage usage */}
            {storageInfo && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-300">Storage used</span>
                <span className="text-sm text-slate-100">
                  {formatStorage(storageInfo.used)}
                  {storageInfo.available > 0 && (
                    <span className="text-slate-400">
                      /{formatStorage(storageInfo.available)}
                    </span>
                  )}
                </span>
              </div>
            )}

            {/* Manual sync button */}
            <div className="pt-2 border-t border-slate-700/50">
              <button
                onClick={handleManualSync}
                disabled={!syncStatus.isOnline || syncStatus.isSyncing}
                className="w-full px-3 py-2 text-sm font-medium rounded-md transition-colors
                  disabled:opacity-50 disabled:cursor-not-allowed
                  bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600/30"
              >
                {syncStatus.isSyncing ? 'Syncing...' : 'Force Sync'}
              </button>
            </div>

            {/* Debug actions (only in development) */}
            {process.env.NODE_ENV === 'development' && (
              <div className="pt-2 border-t border-slate-700/50 space-y-2">
                <button
                  onClick={() => offlineManager.clearOfflineData()}
                  className="w-full px-3 py-1.5 text-xs font-medium rounded-md transition-colors
                    bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30"
                >
                  Clear Offline Data
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SyncStatusIndicator;