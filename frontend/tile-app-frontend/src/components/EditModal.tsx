import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Tile } from '../types';
import { tilesApi } from '../api';
import { modalAnimations, buttonAnimations, iosSpring } from '../animations/springAnimations';

interface EditModalProps {
  tile: Tile | null;
  isOpen: boolean;
  categoryId: string;
  onClose: () => void;
  onSave: (savedTileId?: string) => void;
  onAddTile: (tile: Partial<Tile>) => Promise<Tile>;
  onUpdateTile: (id: string, tile: Partial<Tile>) => Promise<Tile>;
}

export const EditModal: React.FC<EditModalProps> = ({ 
  tile, 
  isOpen, 
  categoryId, 
  onClose, 
  onSave, 
  onAddTile, 
  onUpdateTile 
}) => {
  const [title, setTitle] = useState('');
  const [contentType, setContentType] = useState<Tile['contentType']>('text');
  const [tags, setTags] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageCaption, setImageCaption] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkDescription, setLinkDescription] = useState('');
  const [passwordService, setPasswordService] = useState('');
  const [passwordUsername, setPasswordUsername] = useState('');
  const [passwordPassword, setPasswordPassword] = useState('');
  const [passwordNotes, setPasswordNotes] = useState('');
  const [memorizationTitle, setMemorizationTitle] = useState('');
  const [memorizationText, setMemorizationText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tile) {
      setTitle(tile.title);
      setContentType(tile.contentType);
      setTags(tile.tags.join(', '));

      switch (tile.contentType) {
        case 'image':
          setImageCaption((tile.content as any).caption || '');
          break;
        case 'text':
          setMarkdown((tile.content as any).markdown || '');
          break;
        case 'link':
          setLinkUrl((tile.content as any).url || '');
          setLinkTitle((tile.content as any).title || '');
          setLinkDescription((tile.content as any).description || '');
          break;
        case 'password':
          setPasswordService((tile.content as any).service || '');
          setPasswordUsername((tile.content as any).username || '');
          setPasswordPassword((tile.content as any).password || '');
          setPasswordNotes((tile.content as any).notes || '');
          break;
        case 'memorization':
          setMemorizationTitle((tile.content as any).title || '');
          setMemorizationText((tile.content as any).text || '');
          break;
      }
    } else {
      resetForm();
    }
  }, [tile]);

  const resetForm = () => {
    setTitle('');
    setContentType('text');
    setTags('');
    setImageFile(null);
    setImageCaption('');
    setMarkdown('');
    setLinkUrl('');
    setLinkTitle('');
    setLinkDescription('');
    setPasswordService('');
    setPasswordUsername('');
    setPasswordPassword('');
    setPasswordNotes('');
    setMemorizationTitle('');
    setMemorizationText('');
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      let content: any = {};

      switch (contentType) {
        case 'image':
          if (imageFile) {
            const uploadResponse = await tilesApi.uploadImage(imageFile);
            content = { imagePath: uploadResponse.data.imagePath, caption: imageCaption };
          } else if (tile) {
            content = { ...(tile.content as any), caption: imageCaption };
          }
          break;
        case 'text':
          content = { markdown };
          break;
        case 'link':
          content = { url: linkUrl, title: linkTitle, description: linkDescription };
          break;
        case 'password':
          content = {
            service: passwordService,
            username: passwordUsername,
            password: passwordPassword,
            notes: passwordNotes,
          };
          break;
        case 'memorization':
          content = { title: memorizationTitle, text: memorizationText };
          break;
      }

      const tileData = {
        title,
        categoryId,
        contentType,
        content,
        tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      };

      let savedTile: Tile;

      if (tile) {
        // Editing existing tile
        savedTile = await onUpdateTile(tile.id, tileData);
      } else {
        // Creating new tile
        savedTile = await onAddTile(tileData as any);
      }

      onSave(savedTile.id);
      onClose();
      resetForm();
    } catch (error) {
      console.error('Failed to save tile:', error);
      alert('Failed to save tile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderContentFields = () => {
    switch (contentType) {
      case 'image':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Caption (optional)</label>
              <input
                type="text"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="Add a caption"
              />
            </div>
          </>
        );

      case 'text':
        return (
          <div>
            <label className="block text-sm font-medium mb-2">Markdown Content</label>
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              rows={10}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 font-mono"
              placeholder="# Markdown supported"
            />
          </div>
        );

      case 'link':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">URL *</label>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="https://example.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Title (optional)</label>
              <input
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="Link title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Description (optional)</label>
              <textarea
                value={linkDescription}
                onChange={(e) => setLinkDescription(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="Brief description"
              />
            </div>
          </>
        );

      case 'password':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">Service *</label>
              <input
                type="text"
                value={passwordService}
                onChange={(e) => setPasswordService(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="e.g., Gmail, Netflix"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Username *</label>
              <input
                type="text"
                value={passwordUsername}
                onChange={(e) => setPasswordUsername(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="username or email"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Password *</label>
              <input
                type="text"
                value={passwordPassword}
                onChange={(e) => setPasswordPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 font-mono"
                placeholder="password"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Notes (optional)</label>
              <textarea
                value={passwordNotes}
                onChange={(e) => setPasswordNotes(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="Additional notes"
              />
            </div>
          </>
        );

      case 'memorization':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">Title (optional)</label>
              <input
                type="text"
                value={memorizationTitle}
                onChange={(e) => setMemorizationTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="Passage title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Text *</label>
              <textarea
                value={memorizationText}
                onChange={(e) => setMemorizationText(e.target.value)}
                rows={10}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                placeholder="Enter the text to memorize"
                required
              />
            </div>
          </>
        );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            variants={modalAnimations.backdrop}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            onClick={onClose}
          />
          <motion.div
            variants={modalAnimations.modal}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 flex items-center justify-center p-6 z-50"
          >
            <div className="w-full max-w-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl shadow-2xl shadow-black/20 overflow-hidden flex flex-col max-h-[90vh] border border-gray-200/50 dark:border-slate-700/50">
            
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200/50 dark:border-slate-700/50 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm">
              <motion.h2 
                className="text-2xl font-bold text-gray-900 dark:text-slate-100"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={iosSpring.gentle}
              >
                {tile ? 'Edit Tile' : 'New Tile'}
              </motion.h2>
              <motion.button 
                variants={buttonAnimations}
                whileHover="hover"
                whileTap="tap"
                onClick={onClose} 
                className="p-3 hover:bg-gray-100/80 dark:hover:bg-slate-800/80 rounded-2xl transition-all duration-200"
              >
                <X className="w-6 h-6 text-gray-600 dark:text-slate-400" />
              </motion.button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...iosSpring.gentle, delay: 0.1 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-2xl bg-gray-50/50 dark:bg-gray-700/50 backdrop-blur-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                  placeholder="Tile title"
                  required
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...iosSpring.gentle, delay: 0.2 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Content Type</label>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value as Tile['contentType'])}
                  className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-2xl bg-gray-50/50 dark:bg-gray-700/50 backdrop-blur-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 disabled:opacity-50"
                  disabled={!!tile}
                >
                  <option value="text">Text (Markdown)</option>
                  <option value="image">Image</option>
                  <option value="link">Link</option>
                  <option value="password">Password</option>
                  <option value="memorization">Memorization</option>
                </select>
              </motion.div>

              {renderContentFields()}

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...iosSpring.gentle, delay: 0.4 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-2xl bg-gray-50/50 dark:bg-gray-700/50 backdrop-blur-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                  placeholder="tag1, tag2, tag3"
                />
              </motion.div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-4 p-6 border-t border-gray-200/50 dark:border-gray-700/50 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm">
              <motion.button
                variants={buttonAnimations}
                whileHover="hover"
                whileTap="tap"
                onClick={onClose}
                className="px-6 py-3 text-gray-700 dark:text-gray-300 font-medium bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200/80 dark:hover:bg-gray-600/80 rounded-2xl transition-all duration-200"
              >
                Cancel
              </motion.button>
              <motion.button
                variants={buttonAnimations}
                whileHover="hover"
                whileTap="tap"
                onClick={handleSave}
                disabled={loading || !title}
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold rounded-2xl hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25 transition-all duration-200"
              >
                {loading ? 'Saving...' : 'Save'}
              </motion.button>
            </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
