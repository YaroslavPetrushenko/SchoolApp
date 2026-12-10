import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface Notification {
  id: string | number;
  title: string;
  body: string;
  time: string;
  type: string;
  read: boolean;
  sender?: string;
}

const TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  grade: { label: 'Оценка', icon: '📊', color: 'var(--success)' },
  homework: { label: 'ДЗ', icon: '📝', color: 'var(--accent)' },
  absence: { label: 'Отсутствие', icon: '⚠️', color: 'var(--error)' },
  payment: { label: 'Оплата', icon: '💳', color: 'var(--accent)' },
  schedule: { label: 'Расписание', icon: '📅', color: 'var(--text-secondary)' },
  message: { label: 'Сообщение', icon: '💬', color: 'var(--text-secondary)' },
};

export function NotificationsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/notifications')
      .then((data: any) => {
        const list = data.notifications || [];
        setNotifications(list.map((n: any) => ({
          id: n.id,
          title: n.title,
          body: n.message,
          time: n.created_at ? new Date(n.created_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—',
          type: n.type || 'message',
          read: n.is_read !== false,
          sender: n.sender_name || '—',
        })));
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить уведомления'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? notifications : notifications.filter(n => n.type === filter);
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleBack = () => navigate('/dashboard/student');
  const handleMarkAllRead = () => {
    // Would call API to mark all read
  };

  const filters = [
    { key: 'all', label: 'Все' },
    { key: 'grade', label: 'Оценки' },
    { key: 'homework', label: 'ДЗ' },
    { key: 'absence', label: 'Отсутствия' },
    { key: 'payment', label: 'Оплаты' },
    { key: 'schedule', label: 'Расписание' },
    { key: 'message', label: 'Сообщения' },
  ];

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid var(--border-color)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center', padding: '32px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
          <p style={{ color: 'var(--error)', marginBottom: '16px' }}>{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">Попробовать снова</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Уведомления</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Важные сообщения от школы и учителей</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: '0.85rem', color: 'var(--accent)' }}>
                Пометить все прочитанными
              </button>
            )}
            <button onClick={handleBack} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              Назад
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)', marginBottom: '24px' }}>
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="btn btn-ghost"
              style={{
                padding: '8px 14px',
                fontSize: '0.85rem',
                color: filter === f.key ? 'var(--accent)' : 'var(--text-secondary)',
                backgroundColor: filter === f.key ? 'var(--accent-light)' : 'transparent',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                whiteSpace: 'nowrap',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div>
          {filtered.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🔔</div>
              <div>Уведомлений не найдено</div>
            </div>
          ) : (
            filtered.map((n, i) => (
              <div key={n.id || i} style={{
                padding: '16px 20px',
                backgroundColor: n.read ? 'var(--bg-secondary)' : 'var(--accent-light)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '12px',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: 'var(--radius-md)',
                    backgroundColor: TYPE_CONFIG[n.type] ? TYPE_CONFIG[n.type].color + '20' : 'var(--accent-light)20',
                    color: TYPE_CONFIG[n.type] ? TYPE_CONFIG[n.type].color : 'var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '1.2rem'
                  }}>
                    {TYPE_CONFIG[n.type] ? TYPE_CONFIG[n.type].icon : '📢'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{n.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{n.time}</div>
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.4 }}>{n.body}</div>
                    {n.sender && (
                      <div style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        От: {n.sender}
                      </div>
                    )}
                    {!n.read && (
                      <span style={{
                        display: 'inline-block', marginTop: '8px', padding: '2px 8px',
                        backgroundColor: 'var(--error-light)', color: 'var(--error)',
                        borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600
                      }}>
                        Новое
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Статистика</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Всего уведомлений</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>{notifications.length}</div>
          </div>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Непрочитанных</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: unreadCount > 0 ? 'var(--error)' : 'var(--success)' }}>{unreadCount}</div>
          </div>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Быстрые действия</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/student/grades" className="btn btn-primary">Все оценки</Link>
          <Link to="/dashboard/student/homework" className="btn btn-secondary">Все ДЗ</Link>
        </div>
      </section>
    </div>
  );
}
