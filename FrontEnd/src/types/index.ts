export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface Spec {
  label: string;
  value: string;
}

export interface Plan {
  id: string;
  name: string;
  price: number | string;
  currency: string;
  billingPeriod: 'monthly' | 'yearly';
  storageMb: number;
  ramMb: number;
  cpuCores: number | string;
  bandwidthGb: number | string;
  websites: number;
  features: Record<string, unknown>;
  supportStatus: string;
  isConfigured: boolean;
  isActive: boolean;
  sortOrder: number;
  productName?: string;
  productSlug?: string;
}

export interface Product {
  id: string;
  slug: string;
  nameFa: string;
  descriptionFa: string;
  features: Spec[];
  plans: Plan[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  published: boolean;
  createdAt: string;
  updatedAt?: string;
  categories?: Category[];
}

export interface Order {
  id: string;
  status: 'PENDING' | 'PAID' | 'ACTIVE' | 'CANCELLED' | 'COMPLETED';
  total: number | string;
  currency: string;
  createdAt: string;
  updatedAt?: string;
  planId?: string;
  planName: string;
  productName: string;
  userName?: string;
  userEmail?: string;
}

export interface HostingService {
  id: string;
  domain: string | null;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
  resources?: Record<string, unknown>;
  createdAt: string;
  activatedAt?: string | null;
  planName: string;
  productName: string;
  userName?: string;
  userEmail?: string;
}

export interface Ticket {
  id: string;
  subject: string;
  status: 'OPEN' | 'ANSWERED' | 'CLOSED';
  priority: 'LOW' | 'NORMAL' | 'HIGH';
  createdAt: string;
  updatedAt: string;
  messageCount?: number | string;
  userName?: string;
  userEmail?: string;
}

export interface TicketMessage {
  id: string;
  body: string;
  createdAt: string;
  authorName?: string;
  authorRole?: Role;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
