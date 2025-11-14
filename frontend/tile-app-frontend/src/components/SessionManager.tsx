import React from 'react';
import { Lock, Clock, X } from 'lucide-react';
import { motion } from 'framer-motion';

interface ActiveSession {
  categoryId: string;
  categoryName: string;
  timeRemaining: number;
}

interface SessionManagerProps {
  activeSessions: ActiveSession[];
  onLockCategory: (categoryId: string) => void;
  onLockAll: () => void;
  onExtendSession: (categoryId: string) => void;
}

export const SessionManager: React.FC<SessionManagerProps> = ({
  activeSessions,
  onLockCategory,
  onLockAll,
  onExtendSession,
}) => {
  if (activeSessions.length === 0) {
    return (
      <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-4">
        <div className="flex items-center space-x-2 mb-2">
          <Lock className="w-5 h-5 text-gray-500 dark:text-slate-400" />
          <h3 className="font-semibold text-gray-700 dark:text-slate-300">Active Sessions</h3>
        </div>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          No protected categories are currently unlocked.
        </p>
      </div>
    );
  }

  const formatTimeRemaining = (timeMs: number) => {
    const minutes = Math.floor(timeMs / (1000 * 60));
    const seconds = Math.floor((timeMs % (1000 * 60)) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Lock className="w-5 h-5 text-gray-500 dark:text-slate-400" />
          <h3 className="font-semibold text-gray-700 dark:text-slate-300">Active Sessions</h3>
        </div>
        {activeSessions.length > 1 && (
          <button
            onClick={onLockAll}
            className="text-xs px-3 py-1 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            Lock All
          </button>
        )}
      </div>

      <div className="space-y-3">
        {activeSessions.map(session => (
          <motion.div
            key={session.categoryId}
            layout
            className="flex items-center justify-between bg-white dark:bg-slate-700 rounded-lg p-3"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="font-medium text-gray-700 dark:text-slate-300 truncate">
                  {session.categoryName}
                </span>
              </div>
              <div className="flex items-center space-x-1 mt-1">
                <Clock className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-500 dark:text-slate-400">
                  Expires in {formatTimeRemaining(session.timeRemaining)}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2 ml-2">
              <button
                onClick={() => onExtendSession(session.categoryId)}
                className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                title="Extend session by 5 minutes"
              >
                +5min
              </button>
              <button
                onClick={() => onLockCategory(session.categoryId)}
                className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                title="Lock category now"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-3 text-xs text-gray-500 dark:text-slate-400">
        <p>• Sessions automatically expire after 5 minutes of inactivity</p>
        <p>• Categories lock when navigating away for more than 30 seconds</p>
      </div>
    </div>
  );
};