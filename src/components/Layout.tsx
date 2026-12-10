import { Link, useLocation } from 'react-router-dom';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useOffline } from '../context/OfflineContext';
import { ReactNode } from 'react';
import '../styles/globals.css';
import '../styles/components.css';

const ROLE_ROUTES: Record<string, { path: string; label: string }[]> = {
  owner: [
    { path: '/dashboard/owner', label: 'Обзор' },
    { path: '/dashboard/owner/schools', label: 'Школы' },
    { path: '/dashboard/owner/finance', label: 'Финансы' },
    { path: '/dashboard/owner/directors', label: 'Директора' },
    { path: '/dashboard/owner/reports', label: 'Отчёты' },
  ],
  director: [
    { path: '/dashboard/director', label: 'Обзор' },
    { path: '/dashboard/director/students', label: 'Ученики' },
    { path: '/dashboard/director/teachers', label: 'Учителя' },
    { path: '/dashboard/director/schedule', label: 'Расписание' },
    { path: '/dashboard/director/grades', label: 'Оценки' },
    { path: '/dashboard/director/payments', label: 'Оплаты' },
  ],
  teacher: [
    { path: '/dashboard/teacher', label: 'Журнал' },
    { path: '/dashboard/teacher/grades', label: 'Оценки' },
    { path: '/dashboard/teacher/homework', label: 'ДЗ' },
    { path: '/dashboard/teacher/schedule', label: 'Расписание' },
    { path: '/dashboard/teacher/attendance', label: 'Посещаемость' },
    { path: '/dashboard/teacher/chat', label: 'Чат' },
  ],
  student: [
    { path: '/dashboard/student', label: 'Дневник' },
    { path: '/dashboard/student/grades', label: 'Оценки' },
    { path: '/dashboard/student/schedule', label: 'Расписание' },
    { path: '/dashboard/student/homework', label: 'ДЗ' },
    { path: '/dashboard/student/calendar', label: 'Контрольные' },
    { path: '/dashboard/student/chat', label: 'Чат' },
  ],
  parent: [
    { path: '/dashboard/parent', label: 'Обзор' },
    { path: '/dashboard/parent/grades', label: 'Оценки' },
    { path: '/dashboard/parent/schedule', label: 'Расписание' },
    { path: '/dashboard/parent/payments', label: 'Счета' },
    { path: '/dashboard/parent/chat', label: 'Чат' },
    { path: '/dashboard/parent/sick', label: 'Болезнь' },
  ],
  accountant: [
    { path: '/dashboard/accountant', label: 'Обзор' },
    { path: '/dashboard/accountant/invoices', label: 'Счета' },
    { path: '/dashboard/accountant/payments', label: 'Оплаты' },
    { path: '/dashboard/accountant/debtors', label: 'Должники' },
    { path: '/dashboard/accountant/reports', label: 'Отчёты' },
    { path: '/dashboard/accountant/tariffs', label: 'Тарифы' },
  ],
  admin: [
    { path: '/dashboard/admin', label: 'Обзор' },
    { path: '/dashboard/admin/schools', label: 'Школы' },
    { path: '/dashboard/admin/directors', label: 'Директора' },
    { path: '/dashboard/admin/roles', label: 'Роли' },
    { path: '/dashboard/admin/settings', label: 'Настройки' },
  ],
};

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isOnline } = useOffline();
  const location = useLocation();

  if (!user) return <>{children}</>;

  const routes = ROLE_ROUTES[user.role] || ROLE_ROUTES.student;
  const currentPath = location.pathname;

  const handleLogout = () => {
    logout();
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link to={routes[0].path} style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent)', textDecoration: 'none'
          }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="26" height="26">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
            SchoolApp
          </Link>
          <span style={{
            padding: '4px 10px',
            backgroundColor: 'var(--accent-light)',
            color: 'var(--accent)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.75rem',
            fontWeight: 600,
            textTransform: 'uppercase'
          }}>
            {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS]}
          </span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {routes.map((route) => (
            <Link
              key={route.path}
              to={route.path}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
                fontWeight: 500,
                color: currentPath.startsWith(route.path) ? 'var(--accent)' : 'var(--text-secondary)',
                backgroundColor: currentPath.startsWith(route.path) ? 'var(--accent-light)' : 'transparent',
                textDecoration: 'none',
                transition: 'all var(--transition)',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={(e) => {
                if (!currentPath.startsWith(route.path)) {
                  e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!currentPath.startsWith(route.path)) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              {route.label}
            </Link>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/dashboard/profile" style={{
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            textDecoration: 'none',
            padding: '4px 8px',
            borderRadius: 'var(--radius-sm)',
            transition: 'all 0.2s',
          }}>
            Профиль
          </Link>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user.name}
          </span>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Переключить на ${theme === 'light' ? 'тёмную' : 'светлую'} тему`}
            style={{ position: 'static', padding: '6px 10px' }}
          >
            {theme === 'light' ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            )}
          </button>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
            Выйти
          </button>
        </div>
      </header>

      {!isOnline && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          padding: '8px 24px',
          fontSize: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          Нет соединения — офлайн-режим. Данные могут быть неактуальными.
        </div>
      )}
      <main style={{ flex: 1, padding: '24px', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        {children}
      </main>
    </div>
  );
}