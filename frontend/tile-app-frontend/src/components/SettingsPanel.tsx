import React, { useState } from 'react';
import { X, Moon, Sun, Plus, Trash2, Download, Upload, GripVertical } from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { useApp } from '../AppContext';
import { settingsApi } from '../api';
import { SessionManager } from './SessionManager';
import type { Category } from '../types';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeSessions?: Array<{
    categoryId: string;
    categoryName: string;
    timeRemaining: number;
  }>;
  onLockCategory?: (categoryId: string) => void;
  onLockAllCategories?: () => void;
  onExtendSession?: (categoryId: string) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
  isOpen, 
  onClose,
  activeSessions = [],
  onLockCategory,
  onLockAllCategories,
  onExtendSession,
}) => {
  const { categories, settings, updateSettings, addCategory, deleteCategory, refreshCategories, reorderCategories } = useApp();
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryProtected, setNewCategoryProtected] = useState(false);
  const [newCategoryPassword, setNewCategoryPassword] = useState('');
  const [reorderableCategories, setReorderableCategories] = useState<Category[]>(categories);

  // Update local state when categories change
  React.useEffect(() => {
    setReorderableCategories(categories);
  }, [categories]);

  const handleReorderCategories = async (newOrder: Category[]) => {
    setReorderableCategories(newOrder);
    try {
      const categoryIds = newOrder.map(cat => cat.id);
      await reorderCategories(categoryIds);
    } catch (error) {
      console.error('Failed to reorder categories:', error);
      // Revert to original order on error
      setReorderableCategories(categories);
    }
  };

  const toggleTheme = () => {
    const newTheme = settings.theme === 'light' ? 'dark' : 'light';
    updateSettings({ theme: newTheme });
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    if (newCategoryProtected && !newCategoryPassword) {
      alert('Password is required for protected categories');
      return;
    }

    try {
      await addCategory(
        newCategoryName,
        newCategoryProtected,
        newCategoryProtected ? newCategoryPassword : undefined
      );
      setNewCategoryName('');
      setNewCategoryProtected(false);
      setNewCategoryPassword('');
    } catch (error) {
      alert('Failed to create category');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (id === 'default') {
      alert('Cannot delete the default category');
      return;
    }

    if (confirm('Are you sure? Tiles will be moved to the default category.')) {
      try {
        await deleteCategory(id);
      } catch (error) {
        alert('Failed to delete category');
      }
    }
  };

  const handleExport = async () => {
    try {
      const response = await settingsApi.exportData();
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tile-app-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      alert('Failed to export data');
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await settingsApi.importData(data);
      await refreshCategories();
      alert('Data imported successfully!');
    } catch (error) {
      alert('Failed to import data. Please check the file format.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full md:w-96 bg-white dark:bg-gray-800 shadow-xl z-50 overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold">Settings</h2>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-6">
              {/* Theme */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Appearance</h3>
                <button
                  onClick={toggleTheme}
                  className="flex items-center justify-between w-full p-3 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  <span>Theme</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {settings.theme === 'light' ? 'Light' : 'Dark'}
                    </span>
                    {settings.theme === 'light' ? (
                      <Sun className="w-5 h-5" />
                    ) : (
                      <Moon className="w-5 h-5" />
                    )}
                  </div>
                </button>
              </div>

              {/* Session Management */}
              {(onLockCategory && onLockAllCategories && onExtendSession) && (
                <SessionManager
                  activeSessions={activeSessions}
                  onLockCategory={onLockCategory}
                  onLockAll={onLockAllCategories}
                  onExtendSession={onExtendSession}
                />
              )}

              {/* Categories */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Categories</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Drag to reorder categories (order will apply to navigation)
                </p>
                <Reorder.Group 
                  axis="y" 
                  values={reorderableCategories} 
                  onReorder={handleReorderCategories}
                  className="space-y-2 mb-4"
                >
                  {reorderableCategories.map((category) => (
                    <Reorder.Item 
                      key={category.id} 
                      value={category}
                      className="flex items-center justify-between p-3 bg-gray-100 dark:bg-gray-700 rounded-lg cursor-move hover:bg-gray-200 dark:hover:bg-gray-600"
                    >
                      <div className="flex items-center space-x-2">
                        <GripVertical className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="font-medium">{category.name}</span>
                          {category.hasPassword && (
                            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">(Protected)</span>
                          )}
                        </div>
                      </div>
                      {category.id !== 'default' && (
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
                          className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </Reorder.Item>
                  ))}
                </Reorder.Group>

                {/* Add Category */}
                <div className="space-y-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                  />
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="protected"
                      checked={newCategoryProtected}
                      onChange={(e) => setNewCategoryProtected(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="protected" className="text-sm">Password protected</label>
                  </div>
                  {newCategoryProtected && (
                    <input
                      type="password"
                      value={newCategoryPassword}
                      onChange={(e) => setNewCategoryPassword(e.target.value)}
                      placeholder="Category password"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                    />
                  )}
                  <button
                    onClick={handleAddCategory}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Category</span>
                  </button>
                </div>
              </div>

              {/* Data Management */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Data Management</h3>
                <div className="space-y-2">
                  <button
                    onClick={handleExport}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Data</span>
                  </button>
                  <label className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>Import Data</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImport}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
