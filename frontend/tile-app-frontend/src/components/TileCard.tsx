import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Heart, Edit2, ExternalLink, Eye, EyeOff, X } from 'lucide-react';
import type { Tile } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { assetsBase } from '../config';
import { cardAnimations, buttonAnimations, modalAnimations, iosSpring } from '../animations/springAnimations';

interface TileCardProps {
  tile: Tile;
  onEdit: (tile: Tile) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
}

export const TileCard: React.FC<TileCardProps> = ({ tile, onEdit, onToggleFavorite, onDelete }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const renderContent = () => {
    switch (tile.contentType) {
      case 'image': {
        const content = tile.content as any;
        return (
          <motion.div 
            className="flex flex-col items-center justify-center h-full"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={iosSpring.gentle}
          >
            <motion.img
              src={`${assetsBase}${content.imagePath}`}
              alt={tile.title}
              className="max-w-full max-h-[60vh] object-contain rounded-2xl shadow-lg"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...iosSpring.default, delay: 0.1 }}
            />
            {content.caption && (
              <motion.p 
                className="mt-6 text-base text-gray-600 dark:text-slate-400 text-center max-w-md leading-relaxed"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...iosSpring.gentle, delay: 0.3 }}
              >
                {content.caption}
              </motion.p>
            )}
          </motion.div>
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
          <motion.div 
            className="flex flex-col items-center justify-center h-full space-y-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={iosSpring.gentle}
          >
            <motion.a
              href={content.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-3 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 p-4 bg-blue-50/50 dark:bg-blue-900/20 rounded-2xl backdrop-blur-sm border border-blue-200/30 dark:border-blue-800/30 transition-all duration-200"
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
            >
              <ExternalLink className="w-6 h-6" />
              <span className="text-lg font-medium">{content.title || content.url}</span>
            </motion.a>
            {content.description && (
              <motion.p 
                className="text-gray-600 dark:text-gray-400 text-center max-w-md leading-relaxed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ ...iosSpring.gentle, delay: 0.2 }}
              >
                {content.description}
              </motion.p>
            )}
          </motion.div>
        );
      }

      case 'password': {
        const content = tile.content as any;
        return (
          <motion.div 
            className="flex flex-col justify-center h-full space-y-6 max-w-md mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={iosSpring.gentle}
          >
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...iosSpring.gentle, delay: 0.1 }}
            >
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Service</label>
              <p className="text-xl font-medium text-gray-900 dark:text-slate-100">{content.service}</p>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...iosSpring.gentle, delay: 0.2 }}
            >
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Username</label>
              <p className="text-lg font-mono text-gray-900 dark:text-slate-100 bg-gray-50/50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-200/50 dark:border-slate-700/50">
                {content.username}
              </p>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...iosSpring.gentle, delay: 0.3 }}
            >
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Password</label>
              <div className="flex items-center space-x-3">
                <p className="text-lg font-mono flex-1 text-gray-900 dark:text-slate-100 bg-gray-50/50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-200/50 dark:border-slate-700/50">
                  {showPassword ? content.password : '••••••••••'}
                </p>
                <motion.button
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-3 bg-gray-100/80 dark:bg-slate-700/80 backdrop-blur-sm rounded-xl border border-gray-200/50 dark:border-slate-600/50 transition-all duration-200"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </motion.button>
              </div>
            </motion.div>
            
            {content.notes && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...iosSpring.gentle, delay: 0.4 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Notes</label>
                <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50/50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-200/50 dark:border-slate-700/50 leading-relaxed">
                  {content.notes}
                </p>
              </motion.div>
            )}
          </motion.div>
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
      variants={cardAnimations}
      initial="initial"
      animate="animate"
      exit="exit"
      whileHover="hover"
      whileTap="tap"
      className="relative w-full h-full bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl border border-gray-200/50 dark:border-slate-600/50 rounded-3xl shadow-2xl shadow-black/5 dark:shadow-black/20 p-8 overflow-hidden"
    >
      {/* iOS-style backdrop blur overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent dark:from-slate-700/10 dark:to-transparent rounded-3xl" />
      
      {/* Header */}
      <div className="relative flex items-start justify-between mb-8">
        <div className="flex-1 pr-4">
          <motion.h2 
            className="text-3xl font-bold text-gray-900 dark:text-slate-100 leading-tight mb-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={iosSpring.gentle}
          >
            {tile.title}
          </motion.h2>
          {tile.tags.length > 0 && (
            <motion.div 
              className="flex flex-wrap gap-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ ...iosSpring.gentle, delay: 0.1 }}
            >
              {tile.tags.map((tag, idx) => (
                <motion.span
                  key={idx}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ ...iosSpring.bouncy, delay: 0.2 + idx * 0.05 }}
                  className="px-3 py-1.5 text-sm font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full border border-blue-200/50 dark:border-blue-800/30 backdrop-blur-sm"
                >
                  {tag}
                </motion.span>
              ))}
            </motion.div>
          )}
        </div>
        
        <motion.div 
          className="flex items-center space-x-3"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={iosSpring.gentle}
        >
          <motion.button
            variants={buttonAnimations}
            whileHover="hover"
            whileTap="tap"
            onClick={() => onToggleFavorite(tile.id)}
            className="p-3 bg-white/90 dark:bg-slate-700/90 backdrop-blur-sm rounded-2xl shadow-lg shadow-black/5 dark:shadow-black/20 border border-gray-200/50 dark:border-slate-600/50 transition-all duration-200"
          >
            <Heart
              className={`w-5 h-5 transition-all duration-200 ${
                tile.favorite
                  ? 'fill-red-500 text-red-500 scale-110'
                  : 'text-gray-400 dark:text-slate-500'
              }`}
            />
          </motion.button>
          
          <motion.button
            variants={buttonAnimations}
            whileHover="hover"
            whileTap="tap"
            onClick={() => onEdit(tile)}
            className="p-3 bg-white/90 dark:bg-slate-700/90 backdrop-blur-sm rounded-2xl shadow-lg shadow-black/5 dark:shadow-black/20 border border-gray-200/50 dark:border-slate-600/50 transition-all duration-200"
          >
            <Edit2 className="w-5 h-5 text-gray-600 dark:text-slate-400" />
          </motion.button>
          
          <motion.button
            variants={buttonAnimations}
            whileHover="hover"
            whileTap="tap"
            onClick={() => setShowDeleteConfirm(true)}
            className="p-3 bg-red-50/90 dark:bg-red-900/30 backdrop-blur-sm rounded-2xl shadow-lg shadow-black/5 dark:shadow-black/20 border border-red-200/50 dark:border-red-800/30 transition-all duration-200 hover:bg-red-100/90 dark:hover:bg-red-900/40"
          >
            <X className="w-5 h-5 text-red-600 dark:text-red-400" />
          </motion.button>
        </motion.div>
      </div>

      {/* Content */}
      <motion.div 
        className="flex-1 relative"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...iosSpring.gentle, delay: 0.2 }}
      >
        {renderContent()}
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 rounded-3xl"
            variants={modalAnimations.backdrop}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <motion.div 
              className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl shadow-black/20 max-w-sm mx-6 border border-gray-200/50 dark:border-slate-700/50"
              variants={modalAnimations.modal}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-3">
                Delete Tile?
              </h3>
              <p className="text-gray-600 dark:text-slate-400 mb-6 leading-relaxed">
                Are you sure you want to delete "{tile.title}"? This action cannot be undone.
                {tile.contentType === 'image' && ' The associated image file will also be deleted.'}
              </p>
              <div className="flex justify-end space-x-3">
                <motion.button
                  variants={buttonAnimations}
                  whileHover="hover"
                  whileTap="tap"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-6 py-3 text-gray-600 dark:text-slate-400 font-medium bg-gray-100/80 dark:bg-slate-700/80 backdrop-blur-sm rounded-2xl transition-all duration-200 hover:bg-gray-200/80 dark:hover:bg-slate-600/80"
                >
                  Cancel
                </motion.button>
                <motion.button
                  variants={buttonAnimations}
                  whileHover="hover"
                  whileTap="tap"
                  onClick={() => {
                    onDelete(tile.id);
                    setShowDeleteConfirm(false);
                  }}
                  className="px-6 py-3 bg-red-500 text-white font-medium rounded-2xl transition-all duration-200 hover:bg-red-600 shadow-lg shadow-red-500/20"
                >
                  Delete
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
