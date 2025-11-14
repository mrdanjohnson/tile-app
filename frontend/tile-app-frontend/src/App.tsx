import React, { useState, useEffect, useMemo } from 'react';
import { Settings, Plus, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Lock, Unlock } from 'lucide-react';
import { AppProvider, useApp } from './AppContext';
import { TileCard } from './components/TileCard';
import { EditModal } from './components/EditModal';
import { SettingsPanel } from './components/SettingsPanel';
import { PasswordPrompt } from './components/PasswordPrompt';
import { SearchModal } from './components/SearchModal';
import { SessionWarning } from './components/SessionWarning';
import { InlineCategoryPassword } from './components/InlineCategoryPassword';
import { ToastContainer, useToast } from './components/Toast';
import { useCardSwipe } from './hooks/useCardSwipe';
import { useCategorySession } from './hooks/useCategorySession';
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
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  // Session-based password management
  const {
    unlockCategory,
    lockCategory,
    lockAllCategories,
    isCategoryUnlocked,
    extendSession,
    handleCategoryChange,
    getSessionInfo,
    getActiveSessions,
  } = useCategorySession();
  const [dragState, setDragState] = useState({
    isDragging: false,
    deltaX: 0,
    deltaY: 0,
    direction: null as string | null,
  });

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

  // Store refs for stable function access
  const extendSessionRef = React.useRef(extendSession);
  const isCategoryUnlockedRef = React.useRef(isCategoryUnlocked);
  const getActiveSessionsRef = React.useRef(getActiveSessions);
  
  // Update refs when functions change
  React.useEffect(() => {
    extendSessionRef.current = extendSession;
    isCategoryUnlockedRef.current = isCategoryUnlocked;
    getActiveSessionsRef.current = getActiveSessions;
  });
  
  // Extend session when actively viewing tiles in a protected category
  useEffect(() => {
    const currentCategory = categories.find(c => c.id === currentCategoryId);
    if (currentCategory?.hasPassword && isCategoryUnlockedRef.current(currentCategory.id)) {
      // Extend session every time user interacts with tiles
      extendSessionRef.current(currentCategory.id);
    }
  }, [currentTileIndex, currentCategoryId, categories]);

  // Force re-renders to update session timers
  useEffect(() => {
    const interval = setInterval(() => {
      const activeSessions = getActiveSessionsRef.current();
      if (activeSessions.length > 0) {
        // Force a re-render by updating a dummy state if needed
        // The session hook already handles cleanup, this just ensures UI updates
      }
    }, 1000); // Update every second

    return () => clearInterval(interval);
  }, []); // Empty dependency array to prevent recreating interval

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
    // Always allow navigation to any category - password input will be inline
    handleCategoryChange(newCategory.id);
    setCurrentCategoryId(newCategory.id);
  };

  const handleTileSwipe = (direction: 'up' | 'down') => {
    if (currentTiles.length === 0 || isTransitioning) return;

    setIsTransitioning(true);
    
    if (direction === 'up') {
      setCurrentTileIndex(Math.min(currentTiles.length - 1, currentTileIndex + 1));
    } else {
      setCurrentTileIndex(Math.max(0, currentTileIndex - 1));
    }
    
    // Reset transition state after animation
    setTimeout(() => {
      setIsTransitioning(false);
    }, 300);
  };

  const { swipeHandlers, dragOffset } = useCardSwipe({
    onSwipeLeft: () => handleCategorySwipe('right'),
    onSwipeRight: () => handleCategorySwipe('left'),
    onSwipeUp: () => handleTileSwipe('up'),
    onSwipeDown: () => handleTileSwipe('down'),
    onDragUpdate: (deltaX: number, deltaY: number, direction: string | null, isDragging: boolean) => {
      setDragState({
        isDragging,
        deltaX,
        deltaY,
        direction,
      });
    },
  });

  const handlePasswordVerify = async (password: string): Promise<boolean> => {
    if (!pendingCategoryId) return false;
    
    const isValid = await verifyPassword(pendingCategoryId, password);
    
    if (isValid) {
      // Unlock the category with session management
      unlockCategory(pendingCategoryId);
      
      // Handle category change and set as current
      handleCategoryChange(pendingCategoryId);
      setCurrentCategoryId(pendingCategoryId);
      setPendingCategoryId(null);
      
      const sessionInfo = getSessionInfo(pendingCategoryId);
      const timeMinutes = sessionInfo ? Math.round(sessionInfo.timeRemaining / (1000 * 60)) : 5;
      success('Access granted', `Category unlocked for ${timeMinutes} minutes!`);
    } else {
      error('Access denied', 'Incorrect password. Please try again.');
    }
    
    return isValid;
  };

  const handleEditTile = (tile: Tile) => {
    const category = categories.find(c => c.id === tile.categoryId);
    
    // If category is protected and locked, do nothing - the inline password will be shown
    if (category?.hasPassword && !isCategoryUnlocked(category.id)) {
      return;
    }
    
    // Extend session when actively using the category
    if (category?.hasPassword && isCategoryUnlocked(category.id)) {
      extendSession(category.id);
    }
    
    setEditingTile(tile);
    setShowEditModal(true);
  };

  const handleNewTile = () => {
    const category = categories.find(c => c.id === currentCategoryId);
    
    // If category is protected and locked, do nothing - the inline password will be shown
    if (category?.hasPassword && !isCategoryUnlocked(category.id)) {
      return;
    }
    
    // Extend session when actively using the category
    if (category?.hasPassword && isCategoryUnlocked(category.id)) {
      extendSession(category.id);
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

  const handleSearchSelect = (tileIndex: number) => {
    setCurrentTileIndex(tileIndex);
    setShowSearchModal(false);
    info('Tile found', `Jumped to tile ${tileIndex + 1}`);
  };

  const currentCategory = categories.find(c => c.id === currentCategoryId);
  const currentTile = currentTiles[currentTileIndex];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
            <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin" />
          </div>
          <div className="text-xl font-semibold text-gray-700 dark:text-slate-300">
            Loading...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 overflow-hidden flex flex-col"
      style={{
        // iPhone-specific optimizations
        WebkitOverflowScrolling: 'touch',
        WebkitTapHighlightColor: 'transparent',
        touchAction: 'pan-x pan-y',
        willChange: 'transform', // Optimize for animations
      }}
    >
      {/* Fixed Header */}
      <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-gray-200/50 dark:border-slate-800/50 px-6 py-4 flex items-center justify-between relative z-10 shadow-lg shadow-black/5 dark:shadow-black/20 flex-shrink-0">
        <div className="flex items-center justify-center flex-1">
          <div className="flex items-center space-x-3 bg-gray-50/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl px-4 py-2 border border-gray-200/50 dark:border-slate-700/50">
            <button
              onClick={() => handleCategorySwipe('left')}
              className="p-2 hover:bg-white/80 dark:hover:bg-slate-700/80 rounded-xl transition-all duration-200"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </button>
            
            <div className="flex items-center space-x-2 min-w-[120px] justify-center">
              {currentCategory?.hasPassword && (
                <div className="flex items-center">
                  {isCategoryUnlocked(currentCategory.id) ? (
                    <Unlock className="w-4 h-4 text-green-500" />
                  ) : (
                    <Lock className="w-4 h-4 text-red-500" />
                  )}
                </div>
              )}
              <span className="text-base font-semibold text-gray-700 dark:text-slate-300 text-center">
                {currentCategory?.name || 'Unknown'}
              </span>
            </div>
            
            <button
              onClick={() => handleCategorySwipe('right')}
              className="p-2 hover:bg-white/80 dark:hover:bg-slate-700/80 rounded-xl transition-all duration-200"
            >
              <ChevronRight className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </button>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={handleNewTile}
            className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-200"
          >
            <Plus className="w-5 h-5" />
          </button>
          
          <button
            onClick={() => setShowSettings(true)}
            className="p-3 bg-gray-100/80 dark:bg-slate-700/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-slate-600/50 shadow-sm hover:shadow-md transition-all duration-200"
          >
            <Settings className="w-5 h-5 text-gray-600 dark:text-slate-400" />
          </button>
        </div>
      </header>

      {/* Main Content Area - Card Container */}
      <main 
        {...swipeHandlers}
        className="flex-1 overflow-hidden relative touch-none"
        style={{ 
          touchAction: 'none',
          WebkitUserSelect: 'none',
          userSelect: 'none',
          // Optimize for smooth animations on iPhone
          willChange: 'transform',
          transform: 'translateZ(0)', // Force hardware acceleration
        }}
      >
        {/* Check if current category is protected and locked */}
        {(() => {
          const currentCategory = categories.find(c => c.id === currentCategoryId);
          const isProtectedAndLocked = currentCategory?.hasPassword && !isCategoryUnlocked(currentCategory.id);
          
          if (isProtectedAndLocked) {
            return (
              <InlineCategoryPassword
                categoryName={currentCategory.name}
                onVerifyPassword={(password) => verifyPassword(currentCategory.id, password)}
                onSuccess={() => {
                  unlockCategory(currentCategory.id);
                  const sessionInfo = getSessionInfo(currentCategory.id);
                  const timeMinutes = sessionInfo ? Math.round(sessionInfo.timeRemaining / (1000 * 60)) : 5;
                  success('Access granted', `Category unlocked for ${timeMinutes} minutes!`);
                }}
              />
            );
          }
          
          if (currentTiles.length > 0) {
            return (
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Previous Card (shows when dragging up) */}
            {currentTileIndex > 0 && (
              <div
                className="absolute transition-transform duration-300 ease-out"
                style={{
                  left: '12px',
                  right: '12px', 
                  top: '12px',
                  bottom: '12px',
                  transform: dragState.isDragging && dragState.direction === 'up'
                    ? `translateY(${dragState.deltaY + window.innerHeight}px)` 
                    : `translateY(${window.innerHeight}px)`,
                  opacity: dragState.isDragging && dragState.direction === 'up'
                    ? Math.min(1, Math.abs(dragState.deltaY) / 200)
                    : 0,
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              >
                <TileCard
                  tile={currentTiles[currentTileIndex - 1]}
                  onEdit={handleEditTile}
                  onToggleFavorite={toggleFavorite}
                  onDelete={handleDeleteTile}
                />
              </div>
            )}
            
            {/* Current Card */}
            <div 
              className="absolute transition-transform duration-300 ease-out"
              style={{
                left: '12px',
                right: '12px', 
                top: '12px',
                bottom: '12px',
                transform: dragState.isDragging
                  ? `translate(${dragState.deltaX}px, ${dragState.deltaY}px) scale(${Math.max(0.95, 1 - Math.abs(dragState.deltaX + dragState.deltaY) * 0.0003)})`
                  : isTransitioning 
                    ? 'scale(0.95)' 
                    : 'scale(1)',
                opacity: dragState.isDragging
                  ? Math.max(0.8, 1 - Math.abs(dragState.deltaX + dragState.deltaY) * 0.001)
                  : 1,
                zIndex: 2,
              }}
            >
              <TileCard
                tile={currentTiles[currentTileIndex]}
                onEdit={handleEditTile}
                onToggleFavorite={toggleFavorite}
                onDelete={handleDeleteTile}
              />
            </div>
            
            {/* Next Card (shows when dragging down) */}
            {currentTileIndex < currentTiles.length - 1 && (
              <div
                className="absolute transition-transform duration-300 ease-out"
                style={{
                  left: '12px',
                  right: '12px', 
                  top: '12px',
                  bottom: '12px',
                  transform: dragState.isDragging && dragState.direction === 'down'
                    ? `translateY(${dragState.deltaY - window.innerHeight}px)` 
                    : `translateY(-${window.innerHeight}px)`,
                  opacity: dragState.isDragging && dragState.direction === 'down'
                    ? Math.min(1, dragState.deltaY / 200)
                    : 0,
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              >
                <TileCard
                  tile={currentTiles[currentTileIndex + 1]}
                  onEdit={handleEditTile}
                  onToggleFavorite={toggleFavorite}
                  onDelete={handleDeleteTile}
                />
              </div>
            )}

            {/* Category Navigation Cards */}
            {/* Left Category (shows when dragging right) */}
            {categories.findIndex(c => c.id === currentCategoryId) > 0 && (
              <div
                className="absolute transition-transform duration-300 ease-out"
                style={{
                  left: '12px',
                  right: '12px', 
                  top: '12px',
                  bottom: '12px',
                  transform: dragState.isDragging && dragState.direction === 'right'
                    ? `translateX(${dragState.deltaX - window.innerWidth}px)` 
                    : `translateX(-${window.innerWidth}px)`,
                  opacity: dragState.isDragging && dragState.direction === 'right'
                    ? Math.min(1, dragState.deltaX / 200)
                    : 0,
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              >
                <div className="h-full w-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-3xl border border-gray-200/50 dark:border-slate-700/50 shadow-xl flex items-center justify-center">
                  <div className="text-center">
                    <ChevronLeft className="w-12 h-12 text-gray-400 dark:text-slate-500 mx-auto mb-4" />
                    <div className="text-lg font-semibold text-gray-600 dark:text-slate-400">
                      {categories[categories.findIndex(c => c.id === currentCategoryId) - 1]?.name}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Right Category (shows when dragging left) */}
            {categories.findIndex(c => c.id === currentCategoryId) < categories.length - 1 && (
              <div
                className="absolute transition-transform duration-300 ease-out"
                style={{
                  left: '12px',
                  right: '12px', 
                  top: '12px',
                  bottom: '12px',
                  transform: dragState.isDragging && dragState.direction === 'left'
                    ? `translateX(${dragState.deltaX + window.innerWidth}px)` 
                    : `translateX(${window.innerWidth}px)`,
                  opacity: dragState.isDragging && dragState.direction === 'left'
                    ? Math.min(1, Math.abs(dragState.deltaX) / 200)
                    : 0,
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              >
                <div className="h-full w-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-3xl border border-gray-200/50 dark:border-slate-700/50 shadow-xl flex items-center justify-center">
                  <div className="text-center">
                    <ChevronRight className="w-12 h-12 text-gray-400 dark:text-slate-500 mx-auto mb-4" />
                    <div className="text-lg font-semibold text-gray-600 dark:text-slate-400">
                      {categories[categories.findIndex(c => c.id === currentCategoryId) + 1]?.name}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
            );
          } else {
            return (
              <div className="h-full flex flex-col items-center justify-center text-gray-500 dark:text-slate-400">
                <div className="text-center space-y-6">
                  <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-slate-700 dark:to-slate-600 rounded-3xl flex items-center justify-center mx-auto">
                    <Plus className="w-12 h-12 text-gray-400 dark:text-slate-500" />
                  </div>
                  
                  <div>
                    <p className="text-2xl font-semibold mb-2">No tiles yet</p>
                    <p className="text-gray-400 dark:text-slate-500">Create your first tile to get started</p>
                  </div>
                  
                  <button
                    onClick={handleNewTile}
                    className="px-8 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-200"
                  >
                    Create First Tile
                  </button>
                </div>
              </div>
            );
          }
        })()}
        
        {/* Tile Navigation */}
        {currentTiles.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-3 z-10">
            <button
              onClick={() => handleTileSwipe('down')}
              disabled={currentTileIndex === 0}
              className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 disabled:opacity-30 disabled:cursor-not-allowed border border-gray-200/50 dark:border-slate-700/50"
            >
              <ChevronUp className="w-5 h-5 text-gray-600 dark:text-slate-400" />
            </button>
            
            <button
              onClick={() => setShowSearchModal(true)}
              className="text-sm font-semibold text-gray-600 dark:text-slate-400 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl px-4 py-2 rounded-2xl shadow-lg border border-gray-200/50 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
              title="Tap to search tiles"
            >
              {currentTileIndex + 1} / {currentTiles.length}
            </button>
            
            <button
              onClick={() => handleTileSwipe('up')}
              disabled={currentTileIndex === currentTiles.length - 1}
              className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 disabled:opacity-30 disabled:cursor-not-allowed border border-gray-200/50 dark:border-slate-700/50"
            >
              <ChevronDown className="w-5 h-5 text-gray-600 dark:text-slate-400" />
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
        activeSessions={getActiveSessions().map(session => ({
          categoryId: session.categoryId,
          categoryName: categories.find(c => c.id === session.categoryId)?.name || 'Unknown',
          timeRemaining: session.timeRemaining,
        }))}
        onLockCategory={lockCategory}
        onLockAllCategories={lockAllCategories}
        onExtendSession={(categoryId) => {
          extendSession(categoryId);
          success('Session extended', 'Category will remain unlocked for 5 more minutes');
        }}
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

      <SearchModal
        isOpen={showSearchModal}
        tiles={currentTiles}
        onClose={() => setShowSearchModal(false)}
        onSelectTile={handleSearchSelect}
        categoryName={currentCategory?.name || 'Unknown'}
      />

      {/* Session Warning for Protected Categories */}
      {currentCategory?.hasPassword && isCategoryUnlocked(currentCategory.id) && (() => {
        const sessionInfo = getSessionInfo(currentCategory.id);
        return sessionInfo && sessionInfo.timeRemaining > 0 ? (
          <SessionWarning
            categoryId={currentCategory.id}
            categoryName={currentCategory.name}
            timeRemaining={sessionInfo.timeRemaining}
            onExtendSession={() => {
              extendSession(currentCategory.id);
              success('Session extended', 'Category will remain unlocked for 5 more minutes');
            }}
            onLockNow={() => {
              lockCategory(currentCategory.id);
              info('Category locked', `${currentCategory.name} has been locked for security`);
            }}
          />
        ) : null;
      })()}

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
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
