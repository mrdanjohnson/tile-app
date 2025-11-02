import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Hash, FileText } from 'lucide-react';
import type { Tile } from '../types';

interface SearchResult {
  tile: Tile;
  score: number;
  matchType: 'title' | 'tag';
  matchText: string;
}

interface SearchModalProps {
  isOpen: boolean;
  tiles: Tile[];
  onClose: () => void;
  onSelectTile: (tileIndex: number) => void;
  categoryName: string;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  tiles,
  onClose,
  onSelectTile,
  categoryName,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus the search input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Search logic with fuzzy matching
  const searchTiles = (query: string): SearchResult[] => {
    if (!query.trim()) return [];

    const searchResults: SearchResult[] = [];
    const normalizedQuery = query.toLowerCase().trim();

    tiles.forEach((tile, index) => {
      // Search in title
      const titleScore = getMatchScore(tile.title.toLowerCase(), normalizedQuery);
      if (titleScore > 0) {
        searchResults.push({
          tile,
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
            score: tagScore,
            matchType: 'tag',
            matchText: tag,
          });
        }
      });
    });

    // Sort by score and remove duplicates (keeping highest score)
    const uniqueResults = new Map<string, SearchResult>();
    searchResults.forEach(result => {
      const existing = uniqueResults.get(result.tile.id);
      if (!existing || result.score > existing.score) {
        uniqueResults.set(result.tile.id, result);
      }
    });

    return Array.from(uniqueResults.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // Limit to top 10 results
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
    const results = searchTiles(searchQuery);
    setResults(results);
  }, [searchQuery, tiles]);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center pt-20">
      <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-3xl border border-gray-200/50 dark:border-slate-700/50 shadow-xl w-full max-w-lg mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200/50 dark:border-slate-700/50">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-slate-100">
              Search in {categoryName}
            </h2>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Search titles and tags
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
              placeholder="Type to search..."
              className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Search Results */}
        <div className="max-h-96 overflow-y-auto">
          {searchQuery.trim() === '' ? (
            <div className="p-6 text-center text-gray-500 dark:text-slate-400">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Start typing to search tiles...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-gray-500 dark:text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No tiles found for "{searchQuery}"</p>
            </div>
          ) : (
            <div className="p-3">
              {results.map((result, index) => {
                const tileIndex = tiles.findIndex(t => t.id === result.tile.id);
                return (
                  <button
                    key={result.tile.id}
                    onClick={() => {
                      onSelectTile(tileIndex);
                      onClose();
                    }}
                    className="w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-slate-700/50 rounded-xl transition-colors"
                  >
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-sm font-bold">
                          {tileIndex + 1}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 dark:text-slate-100 truncate">
                          {highlightMatch(result.tile.title, searchQuery)}
                        </div>
                        <div className="flex items-center mt-1 space-x-2">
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
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};