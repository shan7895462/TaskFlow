import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export const signUpSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Full name is required'),
    college: z.string().trim().min(2, 'College name is required'),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d\s()-]{7,18}$/, 'Enter a valid phone number (7–18 digits)'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['super_admin', 'intern']),
    department: z.string().trim().min(2, 'Department is required'),
    bio: z.string().trim().max(300).optional(),
    start_date: z
      .string()
      .trim()
      .regex(isoDateRegex, 'Use YYYY-MM-DD format'),
    end_date: z
      .string()
      .trim()
      .regex(isoDateRegex, 'Use YYYY-MM-DD format'),
  })
  .refine((data) => new Date(data.end_date) >= new Date(data.start_date), {
    message: 'End date must be on or after start date',
    path: ['end_date'],
  });

export const bulkCreateNamesSchema = z
  .object({
    namesText: z.string().trim().min(2, 'Enter at least one name (one per line or comma-separated)'),
    role: z.enum(['super_admin', 'intern']),
    college: z.string().trim().min(2, 'College / Organization is required'),
    department: z.string().trim().min(2, 'Department is required'),
    emailDomain: z.string().trim().min(3, 'Email domain is required (e.g. taskflow.app)'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    start_date: z
      .string()
      .trim()
      .regex(isoDateRegex, 'Use YYYY-MM-DD format'),
    end_date: z
      .string()
      .trim()
      .regex(isoDateRegex, 'Use YYYY-MM-DD format'),
  })
  .refine((data) => new Date(data.end_date) >= new Date(data.start_date), {
    message: 'End date must be on or after start date',
    path: ['end_date'],
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignUpFormValues = z.infer<typeof signUpSchema>;
export type BulkCreateNamesFormValues = z.infer<typeof bulkCreateNamesSchema>;
