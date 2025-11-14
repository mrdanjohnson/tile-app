import React, { useState, useEffect } from 'react';
import { Clock, Lock, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SessionWarningProps {
  categoryId: string;
  categoryName: string;
  timeRemaining: number; // in milliseconds
  onExtendSession: () => void;
  onLockNow: () => void;
}

export const SessionWarning: React.FC<SessionWarningProps> = ({
  categoryId,
  categoryName,
  timeRemaining,
  onExtendSession,
  onLockNow,
}) => {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Show warning when less than 2 minutes remaining
  const warningThreshold = 2 * 60 * 1000; // 2 minutes
  const minutes = Math.ceil(timeRemaining / (1000 * 60));

  useEffect(() => {
    if (timeRemaining <= warningThreshold && timeRemaining > 0 && !dismissed) {
      setShow(true);
    } else {
      setShow(false);
    }
  }, [timeRemaining, warningThreshold, dismissed]);

  // Reset dismissed state when switching categories
  useEffect(() => {
    setDismissed(false);
  }, [categoryId]);

  const handleDismiss = () => {
    setDismissed(true);
    setShow(false);
  };

  const handleExtend = () => {
    onExtendSession();
    setDismissed(true);
    setShow(false);
  };

  if (!show || timeRemaining <= 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -50, scale: 0.9 }}
        transition={{
          type: "spring",
          damping: 25,
          stiffness: 300,
        }}
        className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50"
      >
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/50 rounded-2xl p-4 shadow-xl backdrop-blur-sm min-w-[320px] max-w-[400px]">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0 p-2 bg-amber-100 dark:bg-amber-800/30 rounded-xl">
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  Session Expiring Soon
                </h3>
                <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                  <span className="font-medium">{categoryName}</span> will lock in{' '}
                  <span className="font-bold">{minutes} minute{minutes !== 1 ? 's' : ''}</span>
                </p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="flex-shrink-0 p-1 text-amber-500 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex items-center space-x-2 mt-3">
            <button
              onClick={handleExtend}
              className="flex-1 px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-xl transition-colors"
            >
              Extend Session
            </button>
            <button
              onClick={onLockNow}
              className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-xl transition-colors flex items-center space-x-1"
            >
              <Lock className="w-3 h-3" />
              <span>Lock Now</span>
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};