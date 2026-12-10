import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface DiaryEntry {
  id: string | number;
  date: string;
  dayOfWeek: string;
  subject: string;
  topic: string;
  homework: string;
  teacher: string;
  grade?: number;
  isAbsent: boolean;
}

export function DiaryPage() {
  const navigate = useNavigate();
  const [filterDate, setFilterDate] = useState('all');
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/schedule')
      .then((data: any) => {
        const schedule = data.schedule || [];
        const entries: DiaryEntry[] = schedule.map((s: any) => ({
          id: s.id,
          date: s.created_at ? new Date(s.created_at).toLocaleDateString('ru-RU') : '—',
          dayOfWeek: s.day_of_week ? ['Пн','Вт','Ср','Чт','Пт','Сб'][s.day_of_week - 1] : '—',
          subject: s.subject_name || s.subject || '—',
          topic: s.topic || '—',
          homework: s.homework || '—',
          teacher: s.teacher_name || '—',
          grade: s.grade,
          isAbsent: s.is_cancelled || false,
        }));
        setDiary(entries);
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить дневник'))
      .finally(() => setLoading(false));
  }, []);

  const dates = [...new Set(diary.map(d => d.date))];

  const filtered = filterDate === 'all' ? diary : diary.filter(d => d.date === filterDate);

  const handleBack = () => navigate('/dashboard/student');
  const handleDateClick = (date: string) => setFilterDate(date);

  const getDateLabel = (date: string) => {
    if (date === 'all' || date === '—') return 'Все дни';
    return date;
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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Дневник</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Что проходили на уроках, домашние задания и оценки</p>
          </div>
          <button onClick={handleBack} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Назад
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)', marginBottom: '24px' }}>
          <button
            onClick={() => setFilterDate('all')}
            className="btn btn-ghost"
            style={{
              padding: '8px 14px',
              fontSize: '0.85rem',
              color: filterDate === 'all' ? 'var(--accent)' : 'var(--text-secondary)',
              backgroundColor: filterDate === 'all' ? 'var(--accent-light)' : 'transparent',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              whiteSpace: 'nowrap',
            }}
          >
            Все дни
          </button>
          {dates.map((date) => (
            <button
              key={date}
              onClick={() => handleDateClick(date)}
              className="btn btn-ghost"
              style={{
                padding: '8px 14px',
                fontSize: '0.85rem',
                color: filterDate === date ? 'var(--accent)' : 'var(--text-secondary)',
                backgroundColor: filterDate === date ? 'var(--accent-light)' : 'transparent',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                whiteSpace: 'nowrap',
              }}
            >
              {getDateLabel(date)}
            </button>
          ))}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Дата', 'Предмет', 'Тема урока', 'Домашнее задание', 'Учитель', 'Оценка', 'Статус'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Записей не найдено</td></tr>
              ) : (
                filtered.map((entry, i) => (
                  <tr key={entry.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{entry.date} ({entry.dayOfWeek})</td>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{entry.subject}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{entry.topic}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{entry.homework}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{entry.teacher}</td>
                    <td style={{ padding: '16px' }}>
                      {entry.grade !== undefined ? (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          width: '32px', height: '32px', borderRadius: '50%',
                          backgroundColor: entry.grade >= 4 ? 'var(--success-light)' : entry.grade === 3 ? 'var(--accent-light)' : 'var(--error-light)',
                          color: entry.grade >= 4 ? 'var(--success)' : entry.grade === 3 ? 'var(--accent)' : 'var(--error)',
                          fontWeight: 700
                        }}>
                          {entry.grade}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '16px' }}>
                      {entry.isAbsent ? (
                        <span style={{ padding: '4px 8px', backgroundColor: 'var(--error-light)', color: 'var(--error)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>Отсутствовал</span>
                      ) : (
                        <span style={{ padding: '4px 8px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>Присутствовал</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Быстрые действия</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/student/grades" className="btn btn-primary">Все оценки</Link>
          <Link to="/dashboard/student/homework" className="btn btn-secondary">Домашние задания</Link>
        </div>
      </section>
    </div>
  );
}
