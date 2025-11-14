import axios from 'axios';
import type { Tile, Category, Settings, CreateTileDTO, CreateCategoryDTO } from './types';
import { apiBase } from './config';

const api = axios.create({
  baseURL: apiBase,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const tilesApi = {
  getAll: () => api.get<Tile[]>('/tiles'),
  getByCategory: (categoryId: string) => api.get<Tile[]>(`/tiles/category/${categoryId}`),
  getOne: (id: string) => api.get<Tile>(`/tiles/${id}`),
  create: (tile: CreateTileDTO) => api.post<Tile>('/tiles', tile),
  update: (id: string, tile: Partial<Tile>) => api.put<Tile>(`/tiles/${id}`, tile),
  delete: (id: string) => api.delete(`/tiles/${id}`),
  toggleFavorite: (id: string) => api.post<Tile>(`/tiles/${id}/favorite`),
  search: (query: string) => api.get<Tile[]>(`/tiles/search/${query}`),
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post<{ imagePath: string; filename: string }>('/tiles/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export const categoriesApi = {
  getAll: () => api.get<Category[]>('/categories'),
  getOne: (id: string) => api.get<Category>(`/categories/${id}`),
  create: (category: CreateCategoryDTO) => api.post<Category>('/categories', category),
  update: (id: string, category: Partial<CreateCategoryDTO>) => 
    api.put<Category>(`/categories/${id}`, category),
  delete: (id: string) => api.delete(`/categories/${id}`),
  reorder: (categoryIds: string[]) => 
    api.put<Category[]>('/categories/reorder', { categoryIds }),
  verifyPassword: (id: string, password: string) => 
    api.post<{ valid: boolean }>(`/categories/${id}/verify-password`, { password }),
};

export const settingsApi = {
  get: () => api.get<Settings>('/settings'),
  update: (settings: Partial<Settings>) => api.put<Settings>('/settings', settings),
  exportData: () => api.get('/settings/export'),
  importData: (data: any) => api.post('/settings/import', data),
};

export default api;
