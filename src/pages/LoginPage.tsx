import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import '../styles/globals.css';
import '../styles/components.css';

export function LoginPage() {
  const { login, isLoading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setIsLoading(false);
    }
  };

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
          <h1 className="auth-title">Вход в систему</h1>
          <p className="auth-subtitle">Войдите в свой кабинет</p>
        </header>

        {error && (
          <div className="alert alert-error" role="alert">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="email" className="form-label">Email</label>
            <input
              type="email"
              id="email"
              className="form-input"
              placeholder="owner@schoolapp.ru"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              disabled={isLoading || authLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">Пароль</label>
            <input
              type="password"
              id="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              disabled={isLoading || authLoading}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={isLoading || authLoading}>
            {isLoading || authLoading ? (
              <>
                <span className="spinner" aria-hidden="true"></span>
                Войти...
              </>
            ) : (
              'Войти'
            )}
          </button>
        </form>

        <div className="divider">или</div>

        <details className="demo-credentials">
          <summary>Демо-доступы (пароль: 123456)</summary>
          <ul>
            <li>owner@schoolapp.ru — Владелец</li>
            <li>director@schoolapp.ru — Директор</li>
            <li>teacher@schoolapp.ru — Учитель</li>
            <li>student@schoolapp.ru — Ученик</li>
            <li>parent@schoolapp.ru — Родитель</li>
            <li>accountant@schoolapp.ru — Бухгалтер</li>
            <li>admin@schoolapp.ru — Админ</li>
          </ul>
        </details>
      </div>
    </div>
  );
}
