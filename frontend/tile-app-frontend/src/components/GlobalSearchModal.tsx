import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Hash, FileText, Folder, Wifi, WifiOff } from 'lucide-react';
import type { Tile, Category } from '../types';
import { offlineDB } from '../offlineDB';
import { useApp } from '../AppContext';

interface GlobalSearchResult {
  tile: Tile;
  category: Category;
  score: number;
  matchType: 'title' | 'tag';
  matchText: string;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTile: (categoryId: string, tileIndex: number) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectTile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const inputRef = useRef<HTMLInputElement>(null);

  // Track online status
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auto-focus the search input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Enhanced search logic that works with offline data
  const searchAllTiles = async (query: string): Promise<GlobalSearchResult[]> => {
    if (!query.trim()) return [];

    setIsLoading(true);
    const searchResults: GlobalSearchResult[] = [];
    const normalizedQuery = query.toLowerCase().trim();

    try {
      // Get all categories and tiles from offline storage
      const categories = await offlineDB.getCategories();
      
      for (const category of categories) {
        const tiles = await offlineDB.getTilesByCategory(category.id);
        
        tiles.forEach((tile) => {
          // Search in title
          const titleScore = getMatchScore(tile.title.toLowerCase(), normalizedQuery);
          if (titleScore > 0) {
            searchResults.push({
              tile,
              category,
              score: titleScore * 2, // Weight title matches higher
              matchType: 'title',
              matchText: tile.title,
            });
          }

          // Search in tags
          tile.tags.forEach(tag => {
            const tagScore = getMatchScore(tag.toLowerCase(), normalizedQuery);
            if (tagScore > 0) {
              searchResults.push({
                tile,
                category,
                score: tagScore,
                matchType: 'tag',
                matchText: tag,
              });
            }
          });
        });
      }

      // Sort by score and remove duplicates (keeping highest score)
      const uniqueResults = new Map<string, GlobalSearchResult>();
      searchResults.forEach(result => {
        const key = `${result.category.id}-${result.tile.id}`;
        const existing = uniqueResults.get(key);
        if (!existing || result.score > existing.score) {
          uniqueResults.set(key, result);
        }
      });

      return Array.from(uniqueResults.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 20); // Limit to top 20 results
    } catch (error) {
      console.error('Search error:', error);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  // Simple fuzzy matching score
  const getMatchScore = (text: string, query: string): number => {
    if (text.includes(query)) {
      // Exact substring match gets highest score
      return 100 - (text.length - query.length);
    }

    // Check for fuzzy match (all characters present in order)
    let queryIndex = 0;
    for (let i = 0; i < text.length && queryIndex < query.length; i++) {
      if (text[i] === query[queryIndex]) {
        queryIndex++;
      }
    }

    if (queryIndex === query.length) {
      // All characters found in order, score based on how close they are
      return Math.max(10, 50 - (text.length - query.length));
    }

    return 0;
  };

  // Highlight matching text
  const highlightMatch = (text: string, query: string): React.ReactNode => {
    if (!query.trim()) return text;

    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return text;

    return (
      <>
        {text.substring(0, index)}
        <span className="bg-yellow-200 dark:bg-yellow-900 px-1 rounded">
          {text.substring(index, index + query.length)}
        </span>
        {text.substring(index + query.length)}
      </>
    );
  };

  // Handle search input change
  useEffect(() => {
    const debounceTimer = setTimeout(async () => {
      const results = await searchAllTiles(searchQuery);
      setResults(results);
    }, 300); // Debounce search for 300ms

    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  // Handle escape key to close modal
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  // Handle tile selection
  const handleTileSelect = async (result: GlobalSearchResult) => {
    try {
      // Get all tiles in the category to find the index
      const categoryTiles = await offlineDB.getTilesByCategory(result.category.id);
      const tileIndex = categoryTiles.findIndex(t => t.id === result.tile.id);
      
      if (tileIndex !== -1) {
        onSelectTile(result.category.id, tileIndex);
        onClose();
      }
    } catch (error) {
      console.error('Error selecting tile:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center pt-20">
      <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-3xl border border-gray-200/50 dark:border-slate-700/50 shadow-xl w-full max-w-2xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200/50 dark:border-slate-700/50">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-slate-100">
                Global Search
              </h2>
              {isOffline ? (
                <div title="Searching offline data">
                  <WifiOff className="w-5 h-5 text-orange-500" />
                </div>
              ) : (
                <div title="Online">
                  <Wifi className="w-5 h-5 text-green-500" />
                </div>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Search across all categories {isOffline ? '(offline)' : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-6 border-b border-gray-200/50 dark:border-slate-700/50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles and tags across all categories..."
              className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-slate-100"
            />
            {isLoading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>
        </div>

        {/* Search Results */}
        <div className="max-h-96 overflow-y-auto">
          {searchQuery.trim() === '' ? (
            <div className="p-6 text-center text-gray-500 dark:text-slate-400">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Start typing to search across all categories...</p>
              {isOffline && (
                <p className="text-sm mt-2 text-orange-500">
                  Searching offline data only
                </p>
              )}
            </div>
          ) : results.length === 0 && !isLoading ? (
            <div className="p-6 text-center text-gray-500 dark:text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No tiles found for "{searchQuery}"</p>
            </div>
          ) : (
            <div className="p-3">
              {results.map((result, index) => (
                <button
                  key={`${result.category.id}-${result.tile.id}`}
                  onClick={() => handleTileSelect(result)}
                  className="w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-slate-700/50 rounded-xl transition-colors"
                >
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs font-bold">
                        {index + 1}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 dark:text-slate-100 truncate">
                        {highlightMatch(result.tile.title, searchQuery)}
                      </div>
                      <div className="flex items-center mt-1 space-x-2">
                        <div className="flex items-center text-xs text-gray-500 dark:text-slate-400">
                          <Folder className="w-3 h-3 mr-1" />
                          <span>{result.category.name}</span>
                        </div>
                        {result.matchType === 'tag' && (
                          <div className="flex items-center text-xs text-gray-500 dark:text-slate-400">
                            <Hash className="w-3 h-3 mr-1" />
                            <span>
                              {highlightMatch(result.matchText, searchQuery)}
                            </span>
                          </div>
                        )}
                        {result.tile.tags.length > 0 && result.matchType === 'title' && (
                          <div className="flex items-center space-x-1">
                            {result.tile.tags.slice(0, 2).map(tag => (
                              <span
                                key={tag}
                                className="px-2 py-1 bg-gray-100 dark:bg-slate-600 text-xs text-gray-600 dark:text-slate-300 rounded-md"
                              >
                                #{tag}
                              </span>
                            ))}
                            {result.tile.tags.length > 2 && (
                              <span className="text-xs text-gray-400">
                                +{result.tile.tags.length - 2}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};