import React, { useState } from 'react';
import { X, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SecurePasswordInput } from './SecurePasswordInput';

interface PasswordPromptProps {
  isOpen: boolean;
  categoryName: string;
  onVerify: (password: string) => Promise<boolean>;
  onClose: () => void;
}

export const PasswordPrompt: React.FC<PasswordPromptProps> = ({ isOpen, categoryName, onVerify, onClose }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    
    const isValid = await onVerify(password);
    
    if (isValid) {
      // Securely clear password from memory
      setPassword('');
      onClose();
    } else {
      setError('Incorrect password');
      // Clear password on failed attempt for security
      setPassword('');
    }
    
    setLoading(false);
  };

  const handleClose = () => {
    // Securely clear password from memory
    setPassword('');
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
          >
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-lg shadow-xl p-6 border dark:border-slate-700"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2 flex-1 min-w-0">
                <Lock className="w-5 h-5 text-blue-600 flex-shrink-0" />
                <h2 className="text-lg sm:text-xl font-bold truncate text-gray-900 dark:text-slate-100">Protected Category</h2>
              </div>
              <button onClick={handleClose} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded flex-shrink-0">
                <X className="w-5 h-5 text-gray-600 dark:text-slate-400" />
              </button>
            </div>

            <p className="text-gray-600 dark:text-slate-400 mb-4 text-sm sm:text-base">
              Enter password to access "<span className="font-medium">{categoryName}</span>"
            </p>

            <SecurePasswordInput
              value={password}
              onChange={setPassword}
              onSubmit={handleSubmit}
              placeholder="Password"
              className="w-full px-3 py-2 text-base border border-gray-300 dark:border-slate-600 rounded-lg dark:bg-slate-800 mb-4 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 dark:text-slate-100"
              autoFocus
              disabled={loading}
            />

            {error && (
              <p className="text-red-600 text-sm mb-4">{error}</p>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end space-y-2 sm:space-y-0 sm:space-x-3">
              <button
                onClick={handleClose}
                className="px-4 py-2 text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg order-2 sm:order-1"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || !password}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed order-1 sm:order-2"
              >
                {loading ? 'Verifying...' : 'Unlock'}
              </button>
            </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
