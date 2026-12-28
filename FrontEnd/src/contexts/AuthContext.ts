import { createContext } from 'react';
import type { AuthResponse, User } from '../types';

export interface Credentials {
  email: string;
  password: string;
}

export interface RegisterInput extends Credentials {
  fullName: string;
}

export interface AuthContextValue {
  user: User | null;
  login: (credentials: Credentials) => Promise<AuthResponse>;
  register: (input: RegisterInput) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
