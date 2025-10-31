import React, { useState, useEffect, useMemo } from 'react';
import { useSwipeable } from 'react-swipeable';
import { Settings, Plus, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';
import { AppProvider, useApp } from './AppContext';
import { TileCard } from './components/TileCard';
import { EditModal } from './components/EditModal';
import { SettingsPanel } from './components/SettingsPanel';
import { PasswordPrompt } from './components/PasswordPrompt';
import type { Tile } from './types';
import './index.css';

const AppContent: React.FC = () => {
  const {
    tiles,
    categories,
    settings,
    currentCategoryId,
    currentTileIndex,
    loading,
    setCurrentCategoryId,
    setCurrentTileIndex,
    refreshTiles,
    toggleFavorite,
    deleteTile,
    verifyPassword,
  } = useApp();

  const [showSettings, setShowSettings] = useState(false);
  const [editingTile, setEditingTile] = useState<Tile | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(null);
  const [unlockedCategories, setUnlockedCategories] = useState<Set<string>>(new Set());

  // Filter tiles by current category
  const currentTiles = useMemo(() => {
    return tiles.filter(tile => tile.categoryId === currentCategoryId);
  }, [tiles, currentCategoryId]);

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Reset tile index when category changes
  useEffect(() => {
    setCurrentTileIndex(0);
  }, [currentCategoryId, setCurrentTileIndex]);

  const handleCategorySwipe = (direction: 'left' | 'right') => {
    const currentIndex = categories.findIndex(c => c.id === currentCategoryId);
    let newIndex: number;

    if (direction === 'left') {
      // Settings on far left
      if (currentIndex === 0) {
        setShowSettings(true);
        return;
      }
      newIndex = Math.max(0, currentIndex - 1);
    } else {
      newIndex = Math.min(categories.length - 1, currentIndex + 1);
    }

    const newCategory = categories[newIndex];
    if (newCategory.hasPassword && !unlockedCategories.has(newCategory.id)) {
      setPendingCategoryId(newCategory.id);
      setShowPasswordPrompt(true);
    } else {
      setCurrentCategoryId(newCategory.id);
    }
  };

  const handleTileSwipe = (direction: 'up' | 'down') => {
    if (currentTiles.length === 0) return;

    if (direction === 'up') {
      setCurrentTileIndex(Math.min(currentTiles.length - 1, currentTileIndex + 1));
    } else {
      setCurrentTileIndex(Math.max(0, currentTileIndex - 1));
    }
  };

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => handleCategorySwipe('right'),
    onSwipedRight: () => handleCategorySwipe('left'),
    onSwipedUp: () => handleTileSwipe('up'),
    onSwipedDown: () => handleTileSwipe('down'),
    trackMouse: true,
    delta: 50,
  });

  const handlePasswordVerify = async (password: string): Promise<boolean> => {
    if (!pendingCategoryId) return false;
    
    const isValid = await verifyPassword(pendingCategoryId, password);
    
    if (isValid) {
      setUnlockedCategories(prev => new Set(prev).add(pendingCategoryId));
      setCurrentCategoryId(pendingCategoryId);
      setPendingCategoryId(null);
    }
    
    return isValid;
  };

  const handleEditTile = (tile: Tile) => {
    const category = categories.find(c => c.id === tile.categoryId);
    if (category?.hasPassword && !unlockedCategories.has(category.id)) {
      setPendingCategoryId(category.id);
      setShowPasswordPrompt(true);
      return;
    }
    
    setEditingTile(tile);
    setShowEditModal(true);
  };

  const handleNewTile = () => {
    const category = categories.find(c => c.id === currentCategoryId);
    if (category?.hasPassword && !unlockedCategories.has(category.id)) {
      setPendingCategoryId(category.id);
      setShowPasswordPrompt(true);
      return;
    }
    
    setEditingTile(null);
    setShowEditModal(true);
  };

  const handleSaveTile = async () => {
    await refreshTiles();
    setShowEditModal(false);
    setEditingTile(null);
  };

  const handleDeleteTile = async (id: string) => {
    await deleteTile(id);
    // If we deleted the current tile and there are still tiles, adjust the index
    const newTiles = tiles.filter(tile => tile.id !== id && tile.categoryId === currentCategoryId);
    if (newTiles.length > 0 && currentTileIndex >= newTiles.length) {
      setCurrentTileIndex(newTiles.length - 1);
    } else if (newTiles.length === 0) {
      setCurrentTileIndex(0);
    }
  };

  const currentCategory = categories.find(c => c.id === currentCategoryId);
  const currentTile = currentTiles[currentTileIndex];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-slate-950">
        <div className="text-xl font-semibold text-gray-700 dark:text-slate-300">Loading...</div>
      </div>
    );
  }

  return (
    <div {...swipeHandlers} className="h-screen bg-gray-50 dark:bg-slate-950 overflow-hidden">
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Tile Manager</h1>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleCategorySwipe('left')}
              className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </button>
            <span className="text-sm text-gray-600 dark:text-slate-400">
              {currentCategory?.name || 'Unknown'}
            </span>
            <button
              onClick={() => handleCategorySwipe('right')}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleNewTile}
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="h-[calc(100vh-4rem)] p-4 overflow-hidden">
        {currentTile ? (
          <div className="h-full relative">
            <TileCard
              tile={currentTile}
              onEdit={handleEditTile}
              onToggleFavorite={toggleFavorite}
              onDelete={handleDeleteTile}
            />
            
            {/* Tile Navigation Indicators */}
            {currentTiles.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2">
                <button
                  onClick={() => handleTileSwipe('down')}
                  disabled={currentTileIndex === 0}
                  className="p-2 bg-white dark:bg-slate-800 rounded-full shadow-lg disabled:opacity-30"
                >
                  <ChevronUp className="w-5 h-5 text-gray-600 dark:text-slate-400" />
                </button>
                <div className="text-sm text-gray-600 dark:text-slate-400 bg-white dark:bg-slate-800 px-3 py-1 rounded-full shadow">
                  {currentTileIndex + 1} / {currentTiles.length}
                </div>
                <button
                  onClick={() => handleTileSwipe('up')}
                  disabled={currentTileIndex === currentTiles.length - 1}
                  className="p-2 bg-white dark:bg-slate-800 rounded-full shadow-lg disabled:opacity-30"
                >
                  <ChevronDown className="w-5 h-5 text-gray-600 dark:text-slate-400" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 dark:text-slate-400">
            <p className="text-xl mb-4">No tiles in this category</p>
            <button
              onClick={handleNewTile}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create First Tile
            </button>
          </div>
        )}
      </main>

      {/* Modals */}
      <EditModal
        tile={editingTile}
        isOpen={showEditModal}
        categoryId={currentCategoryId}
        onClose={() => {
          setShowEditModal(false);
          setEditingTile(null);
        }}
        onSave={handleSaveTile}
      />

      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />

      <PasswordPrompt
        isOpen={showPasswordPrompt}
        categoryName={categories.find(c => c.id === pendingCategoryId)?.name || ''}
        onVerify={handlePasswordVerify}
        onClose={() => {
          setShowPasswordPrompt(false);
          setPendingCategoryId(null);
        }}
      />
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
