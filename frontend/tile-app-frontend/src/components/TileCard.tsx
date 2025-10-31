import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Heart, Edit2, ExternalLink, Eye, EyeOff } from 'lucide-react';
import type { Tile } from '../types';
import { motion } from 'framer-motion';
import { assetsBase } from '../config';

interface TileCardProps {
  tile: Tile;
  onEdit: (tile: Tile) => void;
  onToggleFavorite: (id: string) => void;
}

export const TileCard: React.FC<TileCardProps> = ({ tile, onEdit, onToggleFavorite }) => {
  const [showPassword, setShowPassword] = useState(false);

  const renderContent = () => {
    switch (tile.contentType) {
      case 'image': {
        const content = tile.content as any;
        return (
          <div className="flex flex-col items-center justify-center h-full">
            <img
              src={`${assetsBase}${content.imagePath}`}
              alt={tile.title}
              className="max-w-full max-h-[60vh] object-contain rounded-lg"
            />
            {content.caption && (
              <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">{content.caption}</p>
            )}
          </div>
        );
      }

      case 'text': {
        const content = tile.content as any;
        return (
          <div className="prose dark:prose-invert max-w-none overflow-auto h-full">
            <ReactMarkdown>{content.markdown}</ReactMarkdown>
          </div>
        );
      }

      case 'link': {
        const content = tile.content as any;
        return (
          <div className="flex flex-col items-center justify-center h-full space-y-4">
            <a
              href={content.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <ExternalLink className="w-6 h-6" />
              <span className="text-lg">{content.title || content.url}</span>
            </a>
            {content.description && (
              <p className="text-gray-600 dark:text-gray-400 text-center max-w-md">
                {content.description}
              </p>
            )}
          </div>
        );
      }

      case 'password': {
        const content = tile.content as any;
        return (
          <div className="flex flex-col justify-center h-full space-y-4 max-w-md mx-auto">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Service</label>
              <p className="mt-1 text-lg">{content.service}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Username</label>
              <p className="mt-1 text-lg font-mono">{content.username}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
              <div className="flex items-center space-x-2">
                <p className="mt-1 text-lg font-mono flex-1">
                  {showPassword ? content.password : '••••••••••'}
                </p>
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            {content.notes && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{content.notes}</p>
              </div>
            )}
          </div>
        );
      }

      case 'memorization': {
        const content = tile.content as any;
        return (
          <div className="flex flex-col justify-center h-full space-y-4">
            {content.title && (
              <h3 className="text-xl font-semibold text-center">{content.title}</h3>
            )}
            <div className="prose dark:prose-invert max-w-none overflow-auto">
              <p className="text-lg leading-relaxed whitespace-pre-wrap">{content.text}</p>
            </div>
          </div>
        );
      }

      default:
        return <p>Unknown content type</p>;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full h-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 overflow-auto"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{tile.title}</h2>
          {tile.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {tile.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onToggleFavorite(tile.id)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <Heart
              className={`w-5 h-5 ${
                tile.favorite
                  ? 'fill-red-500 text-red-500'
                  : 'text-gray-400 dark:text-gray-500'
              }`}
            />
          </button>
          <button
            onClick={() => onEdit(tile)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <Edit2 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1">{renderContent()}</div>
    </motion.div>
  );
};
