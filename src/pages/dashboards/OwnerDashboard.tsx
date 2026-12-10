import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  icon: React.ReactNode;
}

function StatCard({ title, value, change, icon }: StatCardProps) {
  return (
    <div style={{
      padding: '20px',
      backgroundColor: 'var(--bg-secondary)',
      border: '1px solid var(--border-color)',
      borderRadius: 'var(--radius-md)',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>{title}</p>
          <p style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>{value}</p>
          {change && <p style={{ fontSize: '0.8rem', color: 'var(--success)', marginTop: '4px' }}>{change}</p>}
        </div>
        <div style={{
          width: '48px', height: '48px', borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--accent-light)', color: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export function OwnerDashboard() {
  const [schools, setSchools] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/schools')
      .then((data: any) => setSchools(data.schools || []))
      .catch((err: any) => setError(err.message || 'Не удалось загрузить школы'))
      .finally(() => setLoading(false));
  }, []);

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Панель владельца</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Управление всеми вашими школами в одном месте</p>
          </div>
          <Link to="/dashboard/owner/schools/new" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Добавить школу
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          <StatCard title='Всего школ' value={schools.length} change={schools.length > 0 ? '+' + schools.length + ' всего' : ''} icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>} />
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>Ваши школы</h2>
          <Link to="/dashboard/owner/schools" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>Все школы</Link>
        </div>

        {schools.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p>Школ не найдено</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                  {['Школа', 'Статус', 'Действия'].map((h, i) => (
                    <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schools.map((school, i) => (
                  <tr key={school.id || i} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color var(--transition)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{school.name}</td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: school.is_active ? 'var(--success-light)' : 'var(--accent-light)',
                        color: school.is_active ? 'var(--success)' : 'var(--accent)',
                      }}>
                        {school.is_active ? 'Активна' : 'Неактивна'}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Link to={`/dashboard/owner/schools/${school.id}`} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>Открыть</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={{ marginTop: '32px' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Быстрые действия</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/owner/schools/new" className="btn btn-primary">Создать школу</Link>
          <Link to="/dashboard/owner/directors" className="btn btn-secondary">Назначить директора</Link>
          <Link to="/dashboard/owner/finance" className="btn btn-secondary">Финансовый обзор</Link>
          <Link to="/dashboard/owner/reports" className="btn btn-secondary">Сгенерировать отчёт</Link>
        </div>
      </section>
    </div>
  );
}
