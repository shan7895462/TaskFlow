import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Task title must be at least 3 characters').max(120),
  description: z.string().trim().min(5, 'Add brief instructions for the intern').max(1500),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  assignee_ids: z.array(z.string()).min(1, 'Select at least one intern to assign'),
  due_date: z.string().min(4, 'Due date is required'),
  estimated_hours: z.number().min(0.5, 'Minimum 0.5 hrs').max(200, 'Maximum 200 hrs'),
  tagsText: z.string().optional(),
});

export const submissionSchema = z.object({
  summary: z.string().trim().min(8, 'Summarize what you completed (min 8 chars)').max(1200),
});

export const reviewSchema = z.object({
  review_notes: z.string().trim().min(3, 'Add review notes for the intern').max(800),
});

export type CreateTaskFormValues = z.infer<typeof createTaskSchema>;
export type SubmissionFormValues = z.infer<typeof submissionSchema>;
export type ReviewFormValues = z.infer<typeof reviewSchema>;
