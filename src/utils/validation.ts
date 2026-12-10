import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Неверный формат email'),
  password: z.string().min(1, 'Пароль обязателен'),
});

export const registerSchema = z.object({
  email: z.string().email('Неверный формат email'),
  password: z.string().min(6, 'Пароль минимум 6 символов'),
  role: z.string(),
  full_name: z.string().min(2, 'Имя минимум 2 символа').max(100),
  phone: z.string().optional(),
  school_id: z.number().int().positive().optional(),
});

export const refreshSchema = z.object({
  refresh_token: z.string().min(1, 'Refresh token обязателен'),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Текущий пароль обязателен'),
  new_password: z.string().min(6, 'Новый пароль минимум 6 символов'),
});

export const schoolSchema = z.object({
  name: z.string().min(1, 'Название школы обязательно').max(100),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
});

export const classSchema = z.object({
  school_id: z.number().int().positive('Школа обязательна'),
  name: z.string().min(1, 'Название класса обязательно').max(20),
  grade: z.number().int().min(1).max(11),
  letter: z.string().min(1).max(2),
  homeroom_teacher_id: z.number().int().positive().optional(),
});

export const studentClassSchema = z.object({
  student_id: z.number().int().positive(),
  class_id: z.number().int().positive(),
});

export const teacherClassSchema = z.object({
  teacher_id: z.number().int().positive(),
  class_id: z.number().int().positive(),
  subject: z.string().min(1, 'Предмет обязателен').max(50),
});

export const parentStudentSchema = z.object({
  parent_id: z.number().int().positive(),
  student_id: z.number().int().positive(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SchoolInput = z.infer<typeof schoolSchema>;
export type ClassInput = z.infer<typeof classSchema>;
export type StudentClassInput = z.infer<typeof studentClassSchema>;
export type TeacherClassInput = z.infer<typeof teacherClassSchema>;
export type ParentStudentInput = z.infer<typeof parentStudentSchema>;