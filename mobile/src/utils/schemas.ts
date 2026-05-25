import { z } from 'zod';

const phoneRegex = /^[+\d][\d\s\-()]{7,}$/;
const usernameRegex = /^[a-zA-Z0-9._-]{3,20}$/;

export const loginSchema = z.object({
  identifier: z.string().min(3, 'Enter username or email.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required.'),
    username: z
      .string()
      .regex(
        usernameRegex,
        'Username must be 3-20 chars and can include letters, numbers, dot, underscore, or hyphen.'
      ),
    age: z
      .number()
      .int()
      .min(13, 'Age must be at least 13.')
      .max(100, 'Age seems invalid.'),
    email: z.email('Enter a valid email address.'),
    phoneNumber: z.string().regex(phoneRegex, 'Enter a valid phone number.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Add at least one uppercase letter.')
      .regex(/\d/, 'Add at least one number.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const onboardingIncomeSchema = z.object({
  monthlyIncome: z.number().positive('Income must be greater than zero.'),
});

export const onboardingCurrencySchema = z.object({
  preferredCurrency: z.string().min(3, 'Please select a currency.'),
});

export const onboardingGoalSchema = z.object({
  firstGoalName: z.string().min(2, 'Goal name is required.'),
  firstGoalTarget: z.number().positive('Goal amount must be greater than zero.'),
});

export const onboardingSosSchema = z.object({
  name: z.string().min(2, 'Contact name is required.'),
  phoneNumber: z
    .string()
    .regex(phoneRegex, 'Enter a valid phone number.')
    .or(z.literal(''))
    .optional(),
  emailToSmsAddress: z
    .string()
    .email('Enter a valid email gateway address.')
    .or(z.literal(''))
    .optional(),
  relationship: z.string().optional(),
});

export const goalSchema = z.object({
  name: z.string().min(2, 'Goal name is required.'),
  productName: z.string().optional(),
  targetAmount: z.number().positive('Target amount must be greater than zero.'),
  savedAmount: z.number().min(0, 'Saved amount cannot be negative.'),
  timeframeType: z.enum(['weekly', 'monthly', 'yearly', 'custom']),
  targetDate: z
    .string()
    .optional()
    .refine((value) => !value || !Number.isNaN(Date.parse(value)), 'Enter a valid date.'),
  productUrl: z.string().url('Enter a valid URL.').or(z.literal('')).optional(),
  notes: z.string().optional(),
});

export const expenseSchema = z.object({
  amount: z.number().positive('Amount must be greater than zero.'),
  category: z.string().min(1, 'Category is required.'),
  date: z
    .string()
    .min(1, 'Date is required.')
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date.'),
  note: z.string().optional(),
  merchant: z.string().optional(),
  recurring: z.boolean().optional(),
});

export const settingsSchema = z.object({
  softAlertThreshold: z
    .number()
    .min(1, 'Soft threshold must be at least 1%.')
    .max(100, 'Soft threshold cannot exceed 100%.'),
  hardAlertThreshold: z
    .number()
    .min(1, 'Hard threshold must be at least 1%.')
    .max(200, 'Hard threshold cannot exceed 200%.'),
  currency: z.string().min(3, 'Currency is required.'),
  themeMode: z.enum(['light', 'dark', 'system']),
  notificationsEnabled: z.boolean(),
});

export const sosContactSchema = z.object({
  name: z.string().min(2, 'Contact name is required.'),
  phoneNumber: z
    .string()
    .regex(phoneRegex, 'Enter a valid phone number.')
    .or(z.literal(''))
    .optional(),
  emailToSmsAddress: z
    .string()
    .email('Enter a valid email gateway address.')
    .or(z.literal(''))
    .optional(),
  relationship: z.string().optional(),
  isPrimary: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type GoalFormData = z.infer<typeof goalSchema>;
export type ExpenseFormData = z.infer<typeof expenseSchema>;
export type SettingsFormData = z.infer<typeof settingsSchema>;
export type SosContactFormData = z.infer<typeof sosContactSchema>;
