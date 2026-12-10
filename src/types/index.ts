export type Role =
  | 'owner'
  | 'director'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'accountant'
  | 'admin';

export type Theme = 'light' | 'dark';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  schoolId?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}