import React, { useState, useEffect, useMemo } from 'react';
import { Settings, Plus, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';
import { AppProvider, useApp } from './AppContext';
import { TileCard } from './components/TileCard';
import { EditModal } from './components/EditModal';
import { SettingsPanel } from './components/SettingsPanel';
import { PasswordPrompt } from './components/PasswordPrompt';
import { ToastContainer, useToast } from './components/Toast';
import { useIOSSwipe } from './hooks/useIOSSwipe';
import type { Tile } from './types';
import { motion, AnimatePresence } from 'framer-motion';
import { slideAnimations, buttonAnimations, iosSpring, loadingAnimations, cardAnimations } from './animations/springAnimations';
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
  const [swipeDirection, setSwipeDirection] = useState<'up' | 'down' | null>(null);
  const [dragState, setDragState] = useState({ deltaY: 0, isDragging: false });
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Toast system
  const { toasts, removeToast, success, error, info } = useToast();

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
    if (currentTiles.length === 0 || isTransitioning) return;

    setIsTransitioning(true);
    setSwipeDirection(direction);
    
    if (direction === 'up') {
      setCurrentTileIndex(Math.min(currentTiles.length - 1, currentTileIndex + 1));
    } else {
      setCurrentTileIndex(Math.max(0, currentTileIndex - 1));
    }
    
    // Reset states after animation
    setTimeout(() => {
      setSwipeDirection(null);
      setIsTransitioning(false);
      setDragState({ deltaY: 0, isDragging: false });
    }, 400);
  };

  const { handlers: swipeHandlers, dragState: swipeDragState } = useIOSSwipe({
    onSwipeLeft: () => handleCategorySwipe('right'),
    onSwipeRight: () => handleCategorySwipe('left'),
    onSwipeUp: () => handleTileSwipe('up'),
    onSwipeDown: () => handleTileSwipe('down'),
    onDragUpdate: (deltaX: number, deltaY: number, isDragging: boolean) => {
      // Only track vertical drag for tile transitions (prioritize larger movement)
      if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 10) {
        setDragState({ deltaY, isDragging });
      }
    },
    elasticityThreshold: 80,
    snapThreshold: 120,
  });

  const handlePasswordVerify = async (password: string): Promise<boolean> => {
    if (!pendingCategoryId) return false;
    
    const isValid = await verifyPassword(pendingCategoryId, password);
    
    if (isValid) {
      setUnlockedCategories(prev => new Set(prev).add(pendingCategoryId));
      setCurrentCategoryId(pendingCategoryId);
      setPendingCategoryId(null);
      success('Access granted', 'Category unlocked successfully!');
    } else {
      error('Access denied', 'Incorrect password. Please try again.');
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
    success('Tile saved', 'Your tile has been saved successfully!');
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
    success('Tile deleted', 'The tile has been removed successfully.');
  };

  const currentCategory = categories.find(c => c.id === currentCategoryId);
  const currentTile = currentTiles[currentTileIndex];

  if (loading) {
    return (
      <motion.div 
        className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={iosSpring.gentle}
      >
        <motion.div 
          className="flex flex-col items-center space-y-4"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={iosSpring.bouncy}
        >
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
            <motion.div
              className="w-8 h-8 border-3 border-white border-t-transparent rounded-full"
              animate={{ rotate: 360 }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: "linear",
              }}
            />
          </div>
          <motion.div 
            className="text-xl font-semibold text-gray-700 dark:text-slate-300"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...iosSpring.gentle, delay: 0.2 }}
          >
            Loading...
          </motion.div>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 overflow-hidden flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={iosSpring.gentle}
    >
      {/* Fixed Header */}
      <motion.header 
        className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-gray-200/50 dark:border-slate-800/50 px-6 py-4 flex items-center justify-between relative z-10 shadow-lg shadow-black/5 dark:shadow-black/20 flex-shrink-0"
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={iosSpring.default}
      >
        <div className="flex items-center space-x-6">
          <motion.h1 
            className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent"
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ ...iosSpring.gentle, delay: 0.1 }}
          >
            Tiles
          </motion.h1>
          
          <motion.div 
            className="flex items-center space-x-3 bg-gray-50/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl px-4 py-2 border border-gray-200/50 dark:border-slate-700/50"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ ...iosSpring.bouncy, delay: 0.2 }}
          >
            <motion.button
              variants={buttonAnimations}
              whileHover="hover"
              whileTap="tap"
              onClick={() => handleCategorySwipe('left')}
              className="p-2 hover:bg-white/80 dark:hover:bg-slate-700/80 rounded-xl transition-all duration-200"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </motion.button>
            
            <motion.span 
              className="text-base font-semibold text-gray-700 dark:text-slate-300 min-w-[120px] text-center"
              key={currentCategory?.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={iosSpring.gentle}
            >
              {currentCategory?.name || 'Unknown'}
            </motion.span>
            
            <motion.button
              variants={buttonAnimations}
              whileHover="hover"
              whileTap="tap"
              onClick={() => handleCategorySwipe('right')}
              className="p-2 hover:bg-white/80 dark:hover:bg-slate-700/80 rounded-xl transition-all duration-200"
            >
              <ChevronRight className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </motion.button>
          </motion.div>
        </div>
        
        <motion.div 
          className="flex items-center space-x-3"
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ ...iosSpring.gentle, delay: 0.3 }}
        >
          <motion.button
            variants={buttonAnimations}
            whileHover="hover"
            whileTap="tap"
            onClick={handleNewTile}
            className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-200"
          >
            <Plus className="w-5 h-5" />
          </motion.button>
          
          <motion.button
            variants={buttonAnimations}
            whileHover="hover"
            whileTap="tap"
            onClick={() => setShowSettings(true)}
            className="p-3 bg-gray-100/80 dark:bg-slate-700/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-slate-600/50 shadow-sm hover:shadow-md transition-all duration-200"
          >
            <Settings className="w-5 h-5 text-gray-600 dark:text-slate-400" />
          </motion.button>
        </motion.div>
      </motion.header>

      {/* Main Content Area - Belt-style Card Container */}
      <main 
        {...swipeHandlers}
        className="flex-1 overflow-hidden relative"
      >
        {currentTiles.length > 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Previous Card (shows when dragging up) */}
            {currentTileIndex > 0 && (
              <motion.div
                className="absolute inset-6"
                style={{
                  y: dragState.isDragging && dragState.deltaY < 0 
                    ? dragState.deltaY + 800 
                    : 800,
                  scale: dragState.isDragging && dragState.deltaY < 0 
                    ? Math.min(1, 0.9 + (Math.abs(dragState.deltaY) / 800) * 0.1) 
                    : 0.9,
                  opacity: dragState.isDragging && dragState.deltaY < 0 
                    ? Math.min(1, Math.abs(dragState.deltaY) / 400) 
                    : 0,
                  zIndex: 1,
                }}
                transition={dragState.isDragging ? { duration: 0 } : { type: "spring", damping: 35, stiffness: 600, mass: 0.4 }}
              >
                <TileCard
                  tile={currentTiles[currentTileIndex - 1]}
                  onEdit={handleEditTile}
                  onToggleFavorite={toggleFavorite}
                  onDelete={handleDeleteTile}
                />
              </motion.div>
            )}
            
            {/* Current Card */}
            <motion.div
              className="absolute inset-6"
              style={{
                y: dragState.deltaY,
                scale: dragState.isDragging ? Math.max(0.95, 1 - Math.abs(dragState.deltaY) * 0.0005) : 1,
                opacity: dragState.isDragging ? Math.max(0.8, 1 - Math.abs(dragState.deltaY) * 0.001) : 1,
                zIndex: 2,
              }}
              transition={dragState.isDragging ? { duration: 0 } : { type: "spring", damping: 35, stiffness: 600, mass: 0.4 }}
            >
              <TileCard
                tile={currentTiles[currentTileIndex]}
                onEdit={handleEditTile}
                onToggleFavorite={toggleFavorite}
                onDelete={handleDeleteTile}
              />
            </motion.div>
            
            {/* Next Card (shows when dragging down) */}
            {currentTileIndex < currentTiles.length - 1 && (
              <motion.div
                className="absolute inset-6"
                style={{
                  y: dragState.isDragging && dragState.deltaY > 0 
                    ? dragState.deltaY - 800 
                    : -800,
                  scale: dragState.isDragging && dragState.deltaY > 0 
                    ? Math.min(1, 0.9 + (dragState.deltaY / 800) * 0.1) 
                    : 0.9,
                  opacity: dragState.isDragging && dragState.deltaY > 0 
                    ? Math.min(1, dragState.deltaY / 400) 
                    : 0,
                  zIndex: 1,
                }}
                transition={dragState.isDragging ? { duration: 0 } : { type: "spring", damping: 35, stiffness: 600, mass: 0.4 }}
              >
                <TileCard
                  tile={currentTiles[currentTileIndex + 1]}
                  onEdit={handleEditTile}
                  onToggleFavorite={toggleFavorite}
                  onDelete={handleDeleteTile}
                />
              </motion.div>
            )}
          </div>
        ) : (
            <motion.div 
              className="h-full flex flex-col items-center justify-center text-gray-500 dark:text-slate-400"
              variants={slideAnimations.slideInUp}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <motion.div
                className="text-center space-y-6"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={iosSpring.gentle}
              >
                <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-slate-700 dark:to-slate-600 rounded-3xl flex items-center justify-center mx-auto">
                  <Plus className="w-12 h-12 text-gray-400 dark:text-slate-500" />
                </div>
                
                <div>
                  <p className="text-2xl font-semibold mb-2">No tiles yet</p>
                  <p className="text-gray-400 dark:text-slate-500">Create your first tile to get started</p>
                </div>
                
                <motion.button
                  variants={buttonAnimations}
                  whileHover="hover"
                  whileTap="tap"
                  onClick={handleNewTile}
                  className="px-8 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-200"
                >
                  Create First Tile
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        
        {/* iOS-style Tile Navigation */}
        {currentTiles.length > 1 && (
          <motion.div 
            className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-3 z-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...iosSpring.gentle, delay: 0.4 }}
          >
            <motion.button
              variants={buttonAnimations}
              whileHover="hover"
              whileTap="tap"
              onClick={() => handleTileSwipe('down')}
              disabled={currentTileIndex === 0}
              className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 disabled:opacity-30 disabled:cursor-not-allowed border border-gray-200/50 dark:border-slate-700/50"
            >
              <ChevronUp className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </motion.button>
            
            <motion.div 
              className="text-sm font-semibold text-gray-600 dark:text-slate-400 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl px-4 py-2 rounded-2xl shadow-lg border border-gray-200/50 dark:border-slate-700/50"
              key={currentTileIndex}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={iosSpring.bouncy}
            >
              {currentTileIndex + 1} / {currentTiles.length}
            </motion.div>
            
            <motion.button
              variants={buttonAnimations}
              whileHover="hover"
              whileTap="tap"
              onClick={() => handleTileSwipe('up')}
              disabled={currentTileIndex === currentTiles.length - 1}
              className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 disabled:opacity-30 disabled:cursor-not-allowed border border-gray-200/50 dark:border-slate-700/50"
            >
              <ChevronDown className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </motion.button>
          </motion.div>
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

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </motion.div>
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
