import { z } from 'zod';
import { HttpError } from '../utils/http.js';

export function validate<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new HttpError(
      400,
      result.error.issues[0]?.message ?? 'اطلاعات ورودی معتبر نیست',
      'VALIDATION_ERROR',
    );
  }
  return result.data;
}

const email = z.string().trim().toLowerCase().email('ایمیل معتبر نیست');
const password = z
  .string()
  .min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد')
  .max(128);

export const registerSchema = z.object({
  email,
  password,
  fullName: z
    .string()
    .trim()
    .min(2, 'نام و نام خانوادگی را وارد کنید')
    .max(120),
});

export const loginSchema = z.object({ email, password: z.string().min(1) });
export const refreshSchema = z.object({ refreshToken: z.string().min(20) });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password,
});
export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email,
});
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email,
  message: z
    .string()
    .trim()
    .min(10, 'پیام باید حداقل ۱۰ کاراکتر باشد')
    .max(3000),
});
export const orderSchema = z.object({ planId: z.uuid('پلن معتبر نیست') });
export const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).default('NORMAL'),
  message: z.string().trim().min(3).max(5000),
});
export const ticketMessageSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});
export const articleSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(180)
    .regex(/^[a-z0-9-]+$/, 'نشانی مقاله نامعتبر است'),
  excerpt: z.string().trim().max(500).default(''),
  content: z.string().trim().min(1),
  published: z.boolean().default(false),
  categoryIds: z.array(z.uuid()).default([]),
});
export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'نشانی دسته‌بندی نامعتبر است'),
});
export const planUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  price: z.number().nonnegative().optional(),
  billingPeriod: z.enum(['monthly', 'yearly']).optional(),
  storageMb: z.number().int().nonnegative().optional(),
  ramMb: z.number().int().nonnegative().optional(),
  cpuCores: z.number().nonnegative().optional(),
  bandwidthGb: z.number().nonnegative().optional(),
  websites: z.number().int().nonnegative().optional(),
  features: z.record(z.string(), z.unknown()).optional(),
  supportStatus: z.string().trim().max(160).optional(),
  isConfigured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});
export const productUpdateSchema = z.object({
  nameFa: z.string().trim().min(2).max(160).optional(),
  descriptionFa: z.string().trim().min(10).max(5000).optional(),
  features: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .optional(),
  isActive: z.boolean().optional(),
});
export const userUpdateSchema = z.object({
  role: z.enum(['USER', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
});
export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'ACTIVE', 'CANCELLED', 'COMPLETED']),
});
export const ticketStatusSchema = z.object({
  status: z.enum(['OPEN', 'ANSWERED', 'CLOSED']),
});
export const serviceStatusSchema = z.object({
  status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'CANCELLED']),
});
export const settingsSchema = z.record(z.string(), z.string());
export const notificationSettingsSchema = z.object({
  soundEnabled: z.boolean(),
});
export const productCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(180)
    .regex(/^[a-z0-9-]+$/, 'نشانی محصول نامعتبر است'),
  nameFa: z.string().trim().min(2).max(160),
  descriptionFa: z.string().trim().min(10).max(5000),
  features: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .default([]),
  isActive: z.boolean().default(true),
});
