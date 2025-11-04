import React, { useState, useEffect, useMemo } from 'react';
import { Settings, Plus, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Radio } from 'lucide-react';
import { AppProvider, useApp } from './AppContext';
import { TileCard } from './components/TileCard';
import { EditModal } from './components/EditModal';
import { SettingsPanel } from './components/SettingsPanel';
import { PasswordPrompt } from './components/PasswordPrompt';
import { SearchModal } from './components/SearchModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { ToastContainer, useToast } from './components/Toast';
import MatrixRain from './components/MatrixRain';
import { useCardSwipe } from './hooks/useCardSwipe';
import { offlineManager } from './offlineManager';
import type { Tile } from './types';
import type { SyncStatus } from './offlineDB';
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
    addTile,
    updateTile,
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
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showGlobalSearchModal, setShowGlobalSearchModal] = useState(false);
  const [showSyncDetails, setShowSyncDetails] = useState(false);
  const [matrixActive, setMatrixActive] = useState(false);
  const [matrixTimer, setMatrixTimer] = useState<NodeJS.Timeout | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    lastSync: 0,
    pendingActions: 0,
    isOnline: navigator.onLine,
    isSyncing: false,
    needsSync: false
  });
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

  // Subscribe to sync status changes
  useEffect(() => {
    const unsubscribe = offlineManager.onSyncStatusChange(setSyncStatus);
    return unsubscribe;
  }, []);

  // Close sync details when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showSyncDetails) {
        const target = event.target as Element;
        if (!target.closest('[data-sync-panel]')) {
          setShowSyncDetails(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSyncDetails]);

  // Handle Matrix effect timing - minimum 5 seconds
  useEffect(() => {
    if (syncStatus.isSyncing) {
      // Start the matrix effect immediately when syncing begins
      setMatrixActive(true);
      
      // Clear any existing timer
      if (matrixTimer) {
        clearTimeout(matrixTimer);
      }
      
      // Set a timer for minimum 5 seconds
      const timer = setTimeout(() => {
        // Only stop if syncing has actually finished
        if (!syncStatus.isSyncing) {
          setMatrixActive(false);
        }
      }, 5000);
      
      setMatrixTimer(timer);
    } else if (!syncStatus.isSyncing && matrixActive) {
      // Syncing finished, but we might still be in the minimum 5-second window
      // The timer will handle stopping the effect if it's been 5+ seconds
      
      // If no timer is running, stop immediately (this handles cases where sync took >5 seconds)
      if (!matrixTimer) {
        setMatrixActive(false);
      }
    }

    return () => {
      if (matrixTimer) {
        clearTimeout(matrixTimer);
        setMatrixTimer(null);
      }
    };
  }, [syncStatus.isSyncing, matrixActive, matrixTimer]);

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

  const handleSaveTile = async (savedTileId?: string) => {
    setShowEditModal(false);
    setEditingTile(null);
    
    // Show success message immediately
    success('Tile saved', 'Your tile has been saved successfully!');
    
    // If we have a saved tile ID, navigate to it
    if (savedTileId) {
      // Small delay to allow the modal to close and state to update
      setTimeout(() => {
        // Get current tiles for this category
        const categoryTiles = tiles.filter(t => t.categoryId === currentCategoryId);
        const savedTileIndex = categoryTiles.findIndex(t => t.id === savedTileId);
        
        if (savedTileIndex !== -1) {
          setCurrentTileIndex(savedTileIndex);
          info('Navigated', `Jumped to your ${savedTileIndex !== currentTileIndex ? 'new' : 'updated'} tile`);
        } else {
          // Force a refresh and try again if tile not found immediately
          refreshTiles().then(() => {
            setTimeout(() => {
              const refreshedTiles = tiles.filter(t => t.categoryId === currentCategoryId);
              const foundIndex = refreshedTiles.findIndex(t => t.id === savedTileId);
              if (foundIndex !== -1) {
                setCurrentTileIndex(foundIndex);
                info('Navigated', 'Jumped to your new tile');
              }
            }, 100);
          });
        }
      }, 100);
    }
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

  const handleGlobalSearchSelect = (categoryId: string, tileIndex: number) => {
    setCurrentCategoryId(categoryId);
    setCurrentTileIndex(tileIndex);
    setShowGlobalSearchModal(false);
    const category = categories.find(c => c.id === categoryId);
    info('Tile found', `Switched to ${category?.name || 'category'} - tile ${tileIndex + 1}`);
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
      <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-gray-200/50 dark:border-slate-800/50 px-4 py-3 flex items-center justify-between relative z-10 shadow-lg shadow-black/5 dark:shadow-black/20 flex-shrink-0">
        <div className="flex items-center justify-center flex-1">
          <div className="flex items-center space-x-2 bg-gray-50/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl px-3 py-1.5 border border-gray-200/50 dark:border-slate-700/50">
            <button
              onClick={() => handleCategorySwipe('left')}
              className="p-1.5 hover:bg-white/80 dark:hover:bg-slate-700/80 rounded-lg transition-all duration-200"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-slate-400" />
            </button>
            
            <span className="text-sm font-semibold text-gray-700 dark:text-slate-300 min-w-[100px] text-center">
              {currentCategory?.name || 'Unknown'}
            </span>
            
            <button
              onClick={() => handleCategorySwipe('right')}
              className="p-1.5 hover:bg-white/80 dark:hover:bg-slate-700/80 rounded-lg transition-all duration-200"
            >
              <ChevronRight className="w-4 h-4 text-gray-600 dark:text-slate-400" />
            </button>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={handleNewTile}
            className="p-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
          </button>
          
          {/* Compact Sync Indicator */}
          <button
            data-sync-panel
            onClick={() => setShowSyncDetails(!showSyncDetails)}
            className={`p-2.5 rounded-xl shadow-sm transition-all duration-200 ${
              syncStatus.isSyncing 
                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                : syncStatus.isOnline 
                  ? syncStatus.pendingActions > 0 
                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400'
                    : 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                  : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
            }`}
            title={`${syncStatus.isSyncing ? 'Syncing...' : syncStatus.isOnline ? syncStatus.pendingActions > 0 ? `${syncStatus.pendingActions} pending` : 'Synced' : 'Offline'}`}
          >
            {syncStatus.isSyncing ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Radio className="w-4 h-4" />
            )}
          </button>
          
          <button
            onClick={() => setShowSettings(true)}
            className="p-2.5 bg-gray-100/80 dark:bg-slate-700/80 backdrop-blur-sm rounded-xl border border-gray-200/50 dark:border-slate-600/50 shadow-sm hover:shadow-md transition-all duration-200"
          >
            <Settings className="w-4 h-4 text-gray-600 dark:text-slate-400" />
          </button>
        </div>
      </header>

      {/* Sync Details Panel */}
      {showSyncDetails && (
        <div 
          data-sync-panel
          className="absolute top-16 right-4 bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl border border-gray-200/50 dark:border-slate-700/50 rounded-xl p-4 min-w-64 z-50 shadow-xl"
        >
          <div className="space-y-3">
            {/* Connection status */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-slate-300">Connection</span>
              <span className={`text-sm font-medium ${syncStatus.isOnline ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {syncStatus.isOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            {/* Last sync */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-slate-300">Last sync</span>
              <span className="text-sm text-gray-900 dark:text-slate-100">
                {syncStatus.lastSync === 0 ? 'Never' : (() => {
                  const diff = Date.now() - syncStatus.lastSync;
                  const minutes = Math.floor(diff / 60000);
                  const hours = Math.floor(diff / 3600000);
                  
                  if (minutes < 1) return 'Just now';
                  if (minutes < 60) return `${minutes}m ago`;
                  if (hours < 24) return `${hours}h ago`;
                  
                  return new Date(syncStatus.lastSync).toLocaleDateString();
                })()}
              </span>
            </div>

            {/* Pending actions */}
            {syncStatus.pendingActions > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-slate-300">Pending changes</span>
                <span className="text-sm text-yellow-600 dark:text-yellow-400 font-medium">
                  {syncStatus.pendingActions}
                </span>
              </div>
            )}

            {/* Manual sync button */}
            <div className="pt-2 border-t border-gray-200/50 dark:border-slate-700/50">
              <button
                onClick={async () => {
                  if (syncStatus.isOnline && !syncStatus.isSyncing) {
                    try {
                      await offlineManager.forceSync();
                      setShowSyncDetails(false);
                    } catch (error) {
                      console.error('Manual sync failed:', error);
                    }
                  }
                }}
                disabled={!syncStatus.isOnline || syncStatus.isSyncing}
                className="w-full px-3 py-2 text-sm font-medium rounded-lg transition-colors
                  disabled:opacity-50 disabled:cursor-not-allowed
                  bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-200 dark:hover:bg-blue-900/50"
              >
                {syncStatus.isSyncing ? 'Syncing...' : 'Force Sync'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Matrix Rain Animation - runs for minimum 5 seconds during sync */}
      <MatrixRain isActive={matrixActive} />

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
        {currentTiles.length > 0 ? (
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
        ) : (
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
        )}
        
        {/* Tile Navigation */}
        {currentTiles.length > 0 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-3 z-10">
            {/* Up Arrow - Previous Tile */}
            {currentTiles.length > 1 && (
              <button
                onClick={() => handleTileSwipe('down')}
                disabled={currentTileIndex === 0}
                className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 disabled:opacity-30 disabled:cursor-not-allowed border border-gray-200/50 dark:border-slate-700/50"
              >
                <ChevronUp className="w-5 h-5 text-gray-600 dark:text-slate-400" />
              </button>
            )}
            
            {/* Index/Search Button */}
            <button
              onClick={() => setShowSearchModal(true)}
              onDoubleClick={() => setShowGlobalSearchModal(true)}
              className="text-sm font-semibold text-gray-600 dark:text-slate-400 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl px-4 py-2 rounded-2xl shadow-lg border border-gray-200/50 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
              title="Tap to search in category, double-tap for global search"
            >
              {currentTileIndex + 1} / {currentTiles.length}
            </button>
            
            {/* Down Arrow - Next Tile */}
            {currentTiles.length > 1 && (
              <button
                onClick={() => handleTileSwipe('up')}
                disabled={currentTileIndex === currentTiles.length - 1}
                className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 disabled:opacity-30 disabled:cursor-not-allowed border border-gray-200/50 dark:border-slate-700/50"
              >
                <ChevronDown className="w-5 h-5 text-gray-600 dark:text-slate-400" />
              </button>
            )}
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
        onAddTile={addTile}
        onUpdateTile={updateTile}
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

      <SearchModal
        isOpen={showSearchModal}
        tiles={currentTiles}
        onClose={() => setShowSearchModal(false)}
        onSelectTile={handleSearchSelect}
        categoryName={currentCategory?.name || 'Unknown'}
      />

      <GlobalSearchModal
        isOpen={showGlobalSearchModal}
        onClose={() => setShowGlobalSearchModal(false)}
        onSelectTile={handleGlobalSearchSelect}
      />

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
