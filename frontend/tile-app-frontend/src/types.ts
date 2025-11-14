export interface Tile {
  id: string;
  title: string;
  categoryId: string;
  contentType: 'image' | 'text' | 'link' | 'password' | 'memorization';
  content: ImageContent | TextContent | LinkContent | PasswordContent | MemorizationContent;
  favorite: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ImageContent {
  imagePath: string;
  caption?: string;
}

export interface TextContent {
  markdown: string;
}

export interface LinkContent {
  url: string;
  title?: string;
  description?: string;
}

export interface PasswordContent {
  service: string;
  username: string;
  password: string;
  notes?: string;
}

export interface MemorizationContent {
  text: string;
  title?: string;
}

export interface Category {
  id: string;
  name: string;
  protected: boolean;
  hasPassword: boolean;
  order?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface Settings {
  theme: 'light' | 'dark';
  defaultCategory: string;
  updatedAt?: string;
}

export interface CreateTileDTO {
  title: string;
  categoryId: string;
  contentType: Tile['contentType'];
  content: Tile['content'];
  tags?: string[];
}

export interface CreateCategoryDTO {
  name: string;
  protected?: boolean;
  password?: string;
}
