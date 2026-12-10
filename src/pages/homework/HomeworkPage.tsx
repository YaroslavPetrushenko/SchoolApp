import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface Homework {
  id: string | number;
  subject: string;
  task: string;
  dueDate: string;
  className: string;
  teacher: string;
  status: 'pending' | 'done' | 'overdue';
  submitted?: boolean;
}

export function HomeworkPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [homework, setHomework] = useState<Homework[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/homework?limit=100')
      .then((data: any) => {
        const hwList = data.homework || [];
        setHomework(hwList.map((h: any) => ({
          id: h.id,
          subject: h.subject_name || h.title || '—',
          task: h.description || h.title || '—',
          dueDate: h.deadline ? new Date(h.deadline).toLocaleDateString('ru-RU') : '—',
          className: h.class_name || '—',
          teacher: h.teacher_name || '—',
          status: h.status || 'pending',
          submitted: h.submitted,
        })));
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить домашние задания'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? homework : homework.filter(h => h.status === filter);

  const handleBack = () => navigate('/dashboard/student');

  const filters = [
    { key: 'all', label: 'Все' },
    { key: 'pending', label: 'Не сделано' },
    { key: 'done', label: 'Выполнено' },
    { key: 'overdue', label: 'Просрочено' },
  ];

  const statusLabels: Record<string, { label: string; color: string }> = {
    pending: { label: 'Не сделано', color: 'var(--accent)' },
    done: { label: 'Выполнено', color: 'var(--success)' },
    overdue: { label: 'Просрочено', color: 'var(--error)' },
  };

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Домашние задания</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Все ДЗ по предметам со сроками сдачи</p>
          </div>
          <button onClick={handleBack} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Назад
          </button>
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

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Предмет', 'Задание', 'Срок', 'Класс', 'Учитель', 'Статус', 'Действие'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Заданий не найдено</td></tr>
              ) : (
                filtered.map((hw, i) => (
                  <tr key={hw.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{hw.subject}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{hw.task}</td>
                    <td style={{ padding: '16px', fontWeight: 600, color: hw.status === 'overdue' ? 'var(--error)' : 'var(--text-secondary)' }}>{hw.dueDate}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{hw.className}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{hw.teacher}</td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600,
                        backgroundColor: hw.status === 'done' ? 'var(--success-light)' : hw.status === 'overdue' ? 'var(--error-light)' : 'var(--accent-light)',
                        color: hw.status === 'done' ? 'var(--success)' : hw.status === 'overdue' ? 'var(--error)' : 'var(--accent)',
                      }}>
                        {statusLabels[hw.status].label}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      {hw.status === 'done' ? (
                        <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>✓ Сдано</span>
                      ) : (
                        <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>
                          Отметить готовым
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            flex: 1,
            minWidth: '200px',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Всего заданий</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>{homework.length}</div>
          </div>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            flex: 1,
            minWidth: '200px',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Выполнено</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--success)' }}>{homework.filter(h => h.status === 'done').length}</div>
          </div>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            flex: 1,
            minWidth: '200px',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Просрочено</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--error)' }}>{homework.filter(h => h.status === 'overdue').length}</div>
          </div>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Быстрые действия</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/student/grades" className="btn btn-primary">Все оценки</Link>
          <Link to="/dashboard/student/diary" className="btn btn-secondary">Дневник</Link>
        </div>
      </section>
    </div>
  );
}
