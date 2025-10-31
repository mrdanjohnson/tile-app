import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Tile } from '../types';
import { tilesApi } from '../api';

interface EditModalProps {
  tile: Tile | null;
  isOpen: boolean;
  categoryId: string;
  onClose: () => void;
  onSave: () => void;
}

export const EditModal: React.FC<EditModalProps> = ({ tile, isOpen, categoryId, onClose, onSave }) => {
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

      if (tile) {
        await tilesApi.update(tile.id, tileData);
      } else {
        await tilesApi.create(tileData as any);
      }

      onSave();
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
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
          >
            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh] border dark:border-slate-700"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100">{tile ? 'Edit Tile' : 'New Tile'}</h2>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded">
                <X className="w-5 h-5 text-gray-600 dark:text-slate-400" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                  placeholder="Tile title"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Content Type</label>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value as Tile['contentType'])}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                  disabled={!!tile}
                >
                  <option value="text">Text (Markdown)</option>
                  <option value="image">Image</option>
                  <option value="link">Link</option>
                  <option value="password">Password</option>
                  <option value="memorization">Memorization</option>
                </select>
              </div>

              {renderContentFields()}

              <div>
                <label className="block text-sm font-medium mb-2">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
                  placeholder="tag1, tag2, tag3"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-3 p-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={loading || !title}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
