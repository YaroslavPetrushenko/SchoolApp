import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { config } from '../config';

const jwtSecret: string = config.jwtSecret as string;

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function generateAccessToken(user: { id: number; email: string; role: string }): string {
  return (jwt.sign as any)(
    { id: user.id, email: user.email, role: user.role },
    jwtSecret,
    { expiresIn: config.jwtExpiresIn as string }
  ) as string;
}

export function generateRefreshToken(user: { id: number; email: string; role: string }): string {
  return (jwt.sign as any)(
    { id: user.id, email: user.email, role: user.role, type: 'refresh' },
    jwtSecret,
    { expiresIn: config.refreshExpiresIn as string }
  ) as string;
}

export function verifyToken(token: string): { id: number; email: string; role: string } | null {
  try {
    return (jwt.verify as any)(token, jwtSecret) as { id: number; email: string; role: string };
  } catch {
    return null;
  }
}

export function hashToken(token: string): string {
  return bcrypt.hashSync(token, 10);
}

export function verifyTokenHash(token: string, hash: string): boolean {
  return bcrypt.compareSync(token, hash);
}
