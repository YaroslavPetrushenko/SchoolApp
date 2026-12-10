import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { patchJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

const ROLE_LABELS: Record<string, string> = {
  owner: 'Владелец',
  director: 'Директор',
  teacher: 'Учитель',
  student: 'Ученик',
  parent: 'Родитель',
  accountant: 'Бухгалтер',
  admin: 'Админ',
};

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Заполните все поля');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Новые пароли не совпадают');
      return;
    }

    if (newPassword.length < 6) {
      setError('Пароль должен быть не менее 6 символов');
      return;
    }

    setIsLoading(true);

    try {
      await patchJSON(`/users/${(user as any).id}/password`, {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setSuccess('Пароль успешно изменён');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Не удалось изменить пароль');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="auth-page">
      <button className="theme-toggle" onClick={toggleTheme} aria-label={`Переключить на ${theme === 'light' ? 'тёмную' : 'светлую'} тему`}>
        {theme === 'light' ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
        )}
        <span>{theme === 'light' ? 'Тёмная' : 'Светлая'}</span>
      </button>

      <div className="auth-card" role="main">
        <header className="auth-header">
          <div className="auth-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
            SchoolApp
          </div>
          <h1 className="auth-title">Профиль</h1>
          <p className="auth-subtitle">Ваши личные данные и настройки безопасности</p>
        </header>

        <section style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Личные данные</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>ФИО</p>
              <p style={{ fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 500 }}>{(user as any).full_name || user.name || '—'}</p>
            </div>
            <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Email</p>
              <p style={{ fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 500 }}>{user.email}</p>
            </div>
            <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Роль</p>
              <p style={{ fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 500 }}>{ROLE_LABELS[user.role] || user.role}</p>
            </div>
            {user.schoolId && (
              <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Школа</p>
                <p style={{ fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 500 }}>{user.schoolId}</p>
              </div>
            )}
          </div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success" role="alert">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            <span>{success}</span>
          </div>
        )}

        <section style={{ marginTop: '32px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Смена пароля</h2>
          <form onSubmit={handleChangePassword} noValidate>
            <div className="form-group">
              <label htmlFor="currentPassword" className="form-label">Текущий пароль</label>
              <input
                type="password"
                id="currentPassword"
                className="form-input"
                placeholder="••••••••"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
                disabled={isLoading}
              />
            </div>
            <div className="form-group">
              <label htmlFor="newPassword" className="form-label">Новый пароль</label>
              <input
                type="password"
                id="newPassword"
                className="form-input"
                placeholder="••••••••"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
                autoComplete="new-password"
                minLength={6}
                disabled={isLoading}
              />
              <span className="form-hint">Не менее 6 символов</span>
            </div>
            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">Подтвердите новый пароль</label>
              <input
                type="password"
                id="confirmPassword"
                className="form-input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                disabled={isLoading}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={isLoading} style={{ width: '100%' }}>
              {isLoading ? (
                <>
                  <span className="spinner" aria-hidden="true"></span>
                  Сохранение...
                </>
              ) : (
                'Изменить пароль'
              )}
            </button>
          </form>
        </section>

        <section style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--border-color)' }}>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ width: '100%' }}>
            Выйти из аккаунта
          </button>
        </section>
      </div>
    </div>
  );
}
