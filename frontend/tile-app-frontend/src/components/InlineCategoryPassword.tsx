import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface InlineCategoryPasswordProps {
  categoryName: string;
  onVerifyPassword: (password: string) => Promise<boolean>;
  onSuccess?: () => void;
}

export const InlineCategoryPassword: React.FC<InlineCategoryPasswordProps> = ({
  categoryName,
  onVerifyPassword,
  onSuccess
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    setIsVerifying(true);
    setError('');

    try {
      const isValid = await onVerifyPassword(password);
      if (isValid) {
        setPassword('');
        onSuccess?.();
      } else {
        setError('Incorrect password');
        setPassword('');
      }
    } catch (err) {
      setError('Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center h-full max-w-md mx-auto p-8 space-y-6"
    >
      {/* Lock Icon */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="w-20 h-20 bg-gray-100 dark:bg-slate-700 rounded-full flex items-center justify-center"
      >
        <Lock className="w-10 h-10 text-gray-600 dark:text-slate-300" />
      </motion.div>

      {/* Category Name */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.3 }}
        className="text-center"
      >
        <h2 className="text-2xl font-bold text-gray-800 dark:text-slate-200 mb-2">
          Protected Category
        </h2>
        <p className="text-gray-600 dark:text-slate-400">
          Enter password to access <span className="font-semibold">"{categoryName}"</span>
        </p>
      </motion.div>

      {/* Password Form */}
      <motion.form
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.3 }}
        onSubmit={handleSubmit}
        className="w-full space-y-4"
      >
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            disabled={isVerifying}
            className="w-full px-4 py-3 pr-20 border border-gray-300 dark:border-slate-600 rounded-lg 
                     bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100
                     focus:ring-2 focus:ring-blue-500 focus:border-blue-500 
                     disabled:opacity-50 disabled:cursor-not-allowed"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            disabled={isVerifying}
            className="absolute right-12 top-1/2 transform -translate-y-1/2 p-1 
                     text-gray-400 hover:text-gray-600 dark:hover:text-slate-300
                     disabled:opacity-50"
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
          <button
            type="submit"
            disabled={!password.trim() || isVerifying}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1
                     text-gray-400 hover:text-blue-600 dark:hover:text-blue-400
                     disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red-600 dark:text-red-400 text-sm text-center"
          >
            {error}
          </motion.p>
        )}

        <button
          type="submit"
          disabled={!password.trim() || isVerifying}
          className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 
                   dark:disabled:bg-slate-600 text-white rounded-lg font-medium
                   transition-colors duration-200 disabled:cursor-not-allowed"
        >
          {isVerifying ? 'Verifying...' : 'Unlock Category'}
        </button>
      </motion.form>

      {/* Navigation Hint */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.3 }}
        className="text-sm text-gray-500 dark:text-slate-400 text-center"
      >
        Swipe left or right to navigate to other categories
      </motion.p>
    </motion.div>
  );
};