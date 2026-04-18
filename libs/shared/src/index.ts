// Shared utilities and types
export const APP_NAME = 'Tor App';
export const APP_VERSION = '1.0.0';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'super-admin';
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};
