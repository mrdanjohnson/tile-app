import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, XCircle, Info, X } from 'lucide-react';
import { iosSpring, buttonAnimations } from '../animations/springAnimations';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastProps {
  toast: Toast;
  onRemove: (id: string) => void;
}

const ToastIcon: React.FC<{ type: ToastType }> = ({ type }) => {
  const iconProps = { className: "w-5 h-5" };
  
  switch (type) {
    case 'success':
      return <CheckCircle {...iconProps} className="w-5 h-5 text-green-600" />;
    case 'error':
      return <XCircle {...iconProps} className="w-5 h-5 text-red-600" />;
    case 'warning':
      return <AlertCircle {...iconProps} className="w-5 h-5 text-orange-600" />;
    case 'info':
      return <Info {...iconProps} className="w-5 h-5 text-blue-600" />;
  }
};

const getToastColors = (type: ToastType) => {
  switch (type) {
    case 'success':
      return 'bg-green-50/90 dark:bg-green-900/20 border-green-200/50 dark:border-green-800/30';
    case 'error':
      return 'bg-red-50/90 dark:bg-red-900/20 border-red-200/50 dark:border-red-800/30';
    case 'warning':
      return 'bg-orange-50/90 dark:bg-orange-900/20 border-orange-200/50 dark:border-orange-800/30';
    case 'info':
      return 'bg-blue-50/90 dark:bg-blue-900/20 border-blue-200/50 dark:border-blue-800/30';
  }
};

const ToastComponent: React.FC<ToastProps> = ({ toast, onRemove }) => {
  useEffect(() => {
    const duration = toast.duration || 4000;
    const timer = setTimeout(() => {
      onRemove(toast.id);
    }, duration);

    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onRemove]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -50, scale: 0.95 }}
      transition={iosSpring.bouncy}
      className={`
        relative flex items-start space-x-3 p-4 rounded-2xl shadow-lg backdrop-blur-xl border
        ${getToastColors(toast.type)}
        max-w-sm w-full pointer-events-auto
      `}
    >
      <div className="flex-shrink-0 mt-0.5">
        <ToastIcon type={toast.type} />
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
          {toast.title}
        </p>
        {toast.message && (
          <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">
            {toast.message}
          </p>
        )}
      </div>
      
      <motion.button
        variants={buttonAnimations}
        whileHover="hover"
        whileTap="tap"
        onClick={() => onRemove(toast.id)}
        className="flex-shrink-0 ml-4 p-1 rounded-lg hover:bg-gray-200/50 dark:hover:bg-slate-700/50 transition-colors duration-200"
      >
        <X className="w-4 h-4 text-gray-500 dark:text-slate-400" />
      </motion.button>
    </motion.div>
  );
};

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  return (
    <div className="fixed top-6 right-6 z-50 flex flex-col space-y-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastComponent
            key={toast.id}
            toast={toast}
            onRemove={onRemove}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

// Hook for managing toasts
export const useToast = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { ...toast, id }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const success = (title: string, message?: string, duration?: number) => {
    addToast({ type: 'success', title, message, duration });
  };

  const error = (title: string, message?: string, duration?: number) => {
    addToast({ type: 'error', title, message, duration });
  };

  const warning = (title: string, message?: string, duration?: number) => {
    addToast({ type: 'warning', title, message, duration });
  };

  const info = (title: string, message?: string, duration?: number) => {
    addToast({ type: 'info', title, message, duration });
  };

  return {
    toasts,
    removeToast,
    success,
    error,
    warning,
    info,
  };
};