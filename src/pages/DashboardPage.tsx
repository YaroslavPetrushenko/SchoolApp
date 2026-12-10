import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/globals.css';
import '../styles/components.css';

const ROLE_DASHBOARDS: Record<string, { title: string; description: string; features: string[] }> = {
  owner: {
    title: 'Панель владельца',
    description: 'Управление всеми вашими школами в одном месте',
    features: ['Общая статистика по всем школам', 'Сравнение школ', 'Финансовый обзор', 'Управление директорами'],
  },
  director: {
    title: 'Панель директора',
    description: 'Полный контроль над вашей школой',
    features: ['Ученики и классы', 'Учителя и расписание', 'Оценки и посещаемость', 'Счета и оплаты'],
  },
  teacher: {
    title: 'Журнал учителя',
    description: 'Ведение журнала, оценок и домашних заданий',
    features: ['Поставить оценки', 'Выставить ДЗ классу', 'Средний балл класса', 'Кто болеет/пропустил'],
  },
  student: {
    title: 'Дневник ученика',
    description: 'Ваши оценки, расписание и домашние задания',
    features: ['Оценки в реальном времени', 'Расписание на сегодня', 'Домашние задания', 'Задачи на исправление'],
  },
  parent: {
    title: 'Кабинет родителя',
    description: 'Оценки, расписание и счета вашего ребёнка',
    features: ['Оценки ребёнка', 'Расписание уроков', 'Счета и оплата СБП', 'Кнопка «Ребёнок болеет»'],
  },
  accountant: {
    title: 'Панель бухгалтера',
    description: 'Выставление счетов и контроль оплат',
    features: ['Автосоздание счетов', 'Статусы оплат', 'Список должников', 'Разные тарифы'],
  },
  admin: {
    title: 'Панель администратора',
    description: 'Создание школ, директоров и ролей',
    features: ['Создать школу', 'Назначить директора', 'Управление ролями', 'Системные настройки'],
  },
};

export function DashboardPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  if (!user) {
    navigate('/login');
    return null;
  }

  const dashboard = ROLE_DASHBOARDS[user.role] || ROLE_DASHBOARDS.student;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link to="/dashboard" style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent)', textDecoration: 'none'
          }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="28" height="28">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
            SchoolApp
          </Link>
          <span style={{
            padding: '4px 12px',
            backgroundColor: 'var(--accent-light)',
            color: 'var(--accent)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.8rem',
            fontWeight: 600,
            textTransform: 'uppercase'
          }}>
            {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS]}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {user.name}
          </span>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Переключить на ${theme === 'light' ? 'тёмную' : 'светлую'} тему`}
            style={{ position: 'static' }}
          >
            {theme === 'light' ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            )}
          </button>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            Выйти
          </button>
        </div>
      </header>

      <main style={{ padding: '32px 24px', maxWidth: '900px', margin: '0 auto' }}>
        <section style={{ marginBottom: '40px' }}>
          <h1 style={{
            fontSize: '2rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '8px'
          }}>
            {dashboard.title}
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>
            {dashboard.description}
          </p>
          <p style={{ marginTop: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Войден как: <strong>{user.email}</strong> {user.schoolId ? ` | Школа: ${user.schoolId}` : ''}
          </p>
        </section>

        <section>
          <h2 style={{
            fontSize: '1.25rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '20px'
          }}>
            Доступные функции
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '16px'
          }}>
            {dashboard.features.map((feature, i) => (
              <div key={i} style={{
                padding: '20px',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                transition: 'all var(--transition)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--accent-light)',
                    color: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </div>
                  <span style={{
                    fontSize: '0.95rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    lineHeight: 1.4
                  }}>
                    {feature}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginTop: '40px', paddingTop: '24px', borderTop: '1px solid var(--border-color)' }}>
          <h3 style={{
            fontSize: '1rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            marginBottom: '16px'
          }}>
            Быстрые действия
          </h3>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary">Перейти к разделу</button>
            <button className="btn btn-secondary">Настройки профиля</button>
            <button className="btn btn-ghost">Помощь</button>
          </div>
        </section>
      </main>
    </div>
  );
}