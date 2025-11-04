import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { offlineManager } from './offlineManager';
import { categoriesApi } from './api';
import type { Tile, Category, Settings } from './types';

interface AppContextType {
  tiles: Tile[];
  categories: Category[];
  settings: Settings;
  currentCategoryId: string;
  currentTileIndex: number;
  loading: boolean;
  error: string | null;
  setCurrentCategoryId: (id: string) => void;
  setCurrentTileIndex: (index: number) => void;
  refreshTiles: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  addTile: (tile: Partial<Tile>) => Promise<Tile>;
  updateTile: (id: string, tile: Partial<Tile>) => Promise<Tile>;
  deleteTile: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  addCategory: (name: string, isProtected?: boolean, password?: string) => Promise<void>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  updateSettings: (updates: Partial<Settings>) => Promise<void>;
  verifyPassword: (categoryId: string, password: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<Settings>({ theme: 'light', defaultCategory: 'default' });
  const [currentCategoryId, setCurrentCategoryId] = useState('default');
  const [currentTileIndex, setCurrentTileIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshTiles = async () => {
    try {
      const tiles = await offlineManager.getTiles();
      setTiles(tiles);
    } catch (err) {
      setError('Failed to load tiles');
      console.error(err);
    }
  };

  const refreshCategories = async () => {
    try {
      const categories = await offlineManager.getCategories();
      setCategories(categories);
    } catch (err) {
      setError('Failed to load categories');
      console.error(err);
    }
  };

  const refreshSettings = async () => {
    try {
      const settings = await offlineManager.getSettings();
      if (settings) {
        setSettings(settings);
      }
    } catch (err) {
      setError('Failed to load settings');
      console.error(err);
    }
  };

  const addTile = async (tile: Partial<Tile>): Promise<Tile> => {
    try {
      const createdTile = await offlineManager.createTile(tile as any);
      await refreshTiles();
      return createdTile;
    } catch (err) {
      setError('Failed to create tile');
      throw err;
    }
  };

  const updateTile = async (id: string, tile: Partial<Tile>): Promise<Tile> => {
    try {
      const updatedTile = await offlineManager.updateTile(id, tile);
      await refreshTiles();
      return updatedTile;
    } catch (err) {
      setError('Failed to update tile');
      throw err;
    }
  };

  const deleteTile = async (id: string) => {
    try {
      await offlineManager.deleteTile(id);
      await refreshTiles();
    } catch (err) {
      setError('Failed to delete tile');
      throw err;
    }
  };

  const toggleFavorite = async (id: string) => {
    try {
      const tile = tiles.find(t => t.id === id);
      if (tile) {
        await offlineManager.updateTile(id, { favorite: !tile.favorite });
        await refreshTiles();
      }
    } catch (err) {
      setError('Failed to toggle favorite');
      throw err;
    }
  };

  const addCategory = async (name: string, isProtected = false, password?: string) => {
    try {
      await categoriesApi.create({ name, protected: isProtected, password });
      await refreshCategories();
    } catch (err) {
      setError('Failed to create category');
      throw err;
    }
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    try {
      await categoriesApi.update(id, updates as any);
      await refreshCategories();
    } catch (err) {
      setError('Failed to update category');
      throw err;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await categoriesApi.delete(id);
      await refreshCategories();
    } catch (err) {
      setError('Failed to delete category');
      throw err;
    }
  };

  const updateSettings = async (updates: Partial<Settings>) => {
    try {
      const updatedSettings = await offlineManager.updateSettings(updates);
      setSettings(updatedSettings);
    } catch (err) {
      setError('Failed to update settings');
      throw err;
    }
  };

  const verifyPassword = async (categoryId: string, password: string): Promise<boolean> => {
    try {
      return await offlineManager.verifyPassword(categoryId, password);
    } catch (err) {
      setError('Failed to verify password');
      return false;
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      try {
        await Promise.all([refreshTiles(), refreshCategories(), refreshSettings()]);
      } catch (err) {
        console.error('Failed to load initial data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadInitialData();
  }, []);

  const value: AppContextType = {
    tiles,
    categories,
    settings,
    currentCategoryId,
    currentTileIndex,
    loading,
    error,
    setCurrentCategoryId,
    setCurrentTileIndex,
    refreshTiles,
    refreshCategories,
    refreshSettings,
    addTile,
    updateTile,
    deleteTile,
    toggleFavorite,
    addCategory,
    updateCategory,
    deleteCategory,
    updateSettings,
    verifyPassword,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
