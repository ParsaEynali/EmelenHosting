export type Role = 'USER' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface TokenUser {
  id: string;
  role: Role;
}
