import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  jwtSecret: process.env.JWT_SECRET || 'schoolapp-super-secret-jwt-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  refreshExpiresIn: process.env.REFRESH_EXPIRES_IN || '30d',
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '10', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV || 'development',
};

export const ROLES = [
  'owner',
  'director',
  'teacher',
  'student',
  'parent',
  'accountant',
  'admin',
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  owner: ['schools:read', 'schools:write', 'users:read', 'users:write', 'grades:read', 'grades:write', 'schedule:read', 'schedule:write', 'homework:read', 'homework:write', 'chat:read', 'chat:write', 'payments:read', 'payments:write', 'reports:read'],
  director: ['school:read', 'school:write', 'users:read', 'users:write', 'grades:read', 'grades:write', 'schedule:read', 'schedule:write', 'homework:read', 'homework:write', 'chat:read', 'chat:write', 'payments:read', 'reports:read'],
  teacher: ['grades:read', 'grades:write', 'schedule:read', 'homework:read', 'homework:write', 'chat:read', 'chat:write'],
  student: ['grades:read', 'schedule:read', 'homework:read', 'chat:read', 'chat:write'],
  parent: ['grades:read', 'schedule:read', 'homework:read', 'chat:read', 'chat:write', 'payments:read', 'payments:write'],
  accountant: ['payments:read', 'payments:write', 'users:read', 'reports:read'],
  admin: ['schools:read', 'schools:write', 'users:read', 'users:write', 'roles:write', 'grades:read', 'grades:write', 'schedule:read', 'schedule:write', 'homework:read', 'homework:write', 'chat:read', 'chat:write', 'payments:read', 'payments:write', 'reports:read'],
};
