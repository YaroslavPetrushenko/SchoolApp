import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface Grade {
  id: string | number;
  subject: string;
  value: number;
  type: string;
  date: string;
  comment?: string;
  teacher_name?: string;
  class_name?: string;
  student_name?: string;
}

export function GradesPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/grades?limit=100')
      .then((data: any) => {
        const gradesList = data.grades || [];
        setGrades(gradesList.map((g: any) => ({
          id: g.id,
          subject: g.subject,
          value: g.value,
          type: g.type || 'Контрольная',
          date: g.created_at ? new Date(g.created_at).toLocaleDateString('ru-RU') : '—',
          comment: g.comment || '—',
          teacher_name: g.teacher_name || '—',
          class_name: g.class_name || '—',
        })));
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить оценки'))
      .finally(() => setLoading(false));
  }, []);

  const filteredGrades = filter === 'all' ? grades : grades.filter(g => g.type === filter);

  const handleBack = () => navigate('/dashboard/student');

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

  const filters = [
    { key: 'all', label: 'Все' },
    { key: 'Контрольная', label: 'Контрольные' },
    { key: 'Сочинение', label: 'Сочинения' },
    { key: 'Лабораторная', label: 'Лабораторные' },
    { key: 'Устный ответ', label: 'Устные ответы' },
    { key: 'Практическая', label: 'Практические' },
    { key: 'Тест', label: 'Тесты' },
  ];

  const subjectStats = grades.reduce((acc: Record<string, { total: number; count: number }>, g) => {
    if (!acc[g.subject]) acc[g.subject] = { total: 0, count: 0 };
    acc[g.subject].total += g.value;
    acc[g.subject].count += 1;
    return acc;
  }, {});

  return (
    <div>
      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Оценки</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Все оценки за текущую успеваемость</p>
          </div>
          <button onClick={handleBack} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Назад
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '24px' }}>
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
                {['Предмет', 'Тип', 'Оценка', 'Дата', 'Комментарий', 'Учитель', 'Класс'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredGrades.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Оценок не найдено</td></tr>
              ) : (
                filteredGrades.map((g, i) => (
                  <tr key={g.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{g.subject}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{g.type}</td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: '32px', height: '32px', borderRadius: '50%',
                        backgroundColor: g.value >= 4 ? 'var(--success-light)' : g.value === 3 ? 'var(--accent-light)' : 'var(--error-light)',
                        color: g.value >= 4 ? 'var(--success)' : g.value === 3 ? 'var(--accent)' : 'var(--error)',
                        fontWeight: 700
                      }}>
                        {g.value}
                      </span>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{g.date}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{g.comment || '—'}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{g.teacher_name}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{g.class_name}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Средний балл по предметам</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          {Object.entries(subjectStats).map(([subject, stats], i) => {
            const avg = (stats.total / stats.count).toFixed(1);
            return (
              <div key={i} style={{
                padding: '20px',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{subject}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Средний балл</div>
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{avg}</div>
                </div>
              </div>
            );
          })}
          {Object.keys(subjectStats).length === 0 && (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <p>Предметов не найдено</p>
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Быстрые действия</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/student/diary" className="btn btn-primary">Дневник</Link>
          <Link to="/dashboard/student/homework" className="btn btn-secondary">Домашние задания</Link>
        </div>
      </section>
    </div>
  );
}
