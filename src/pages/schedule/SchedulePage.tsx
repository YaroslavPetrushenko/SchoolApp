import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface Lesson {
  id: string | number;
  time: string;
  subject: string;
  teacher: string;
  room: string;
  className: string;
  week: 'numerator' | 'denominator' | 'both';
  cancelled?: boolean;
  replacedBy?: string;
  replacedRoom?: string;
  displaySubject?: string;
  displayTeacher?: string;
  displayRoom?: string;
}

const BELL_SCHEDULE = [
  { start: '08:30', end: '09:15', lesson: 1 },
  { start: '09:25', end: '10:10', lesson: 2 },
  { start: '10:30', end: '11:15', lesson: 3 },
  { start: '11:25', end: '12:10', lesson: 4 },
  { start: '12:20', end: '13:05', lesson: 5 },
  { start: '13:15', end: '14:00', lesson: 6 },
  { start: '14:10', end: '14:55', lesson: 7 },
  { start: '15:05', end: '15:50', lesson: 8 },
];

export function SchedulePage() {
  const navigate = useNavigate();
  const [currentWeek, setCurrentWeek] = useState<'numerator' | 'denominator'>('numerator');
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/schedule/current-week')
      .then((data: any) => {
        setCurrentWeek(data.current_week || 'numerator');
      })
      .catch(() => {});

    getJSON('/schedule')
      .then((data: any) => {
        const schedule = data.schedule || [];
        const lessonList: Lesson[] = schedule.map((s: any) => ({
          id: s.id,
          time: `${s.lesson_number >= 1 && s.lesson_number <= 8 ? BELL_SCHEDULE[s.lesson_number - 1].start : '—'}-${s.lesson_number >= 1 && s.lesson_number <= 8 ? BELL_SCHEDULE[s.lesson_number - 1].end : '—'}`,
          subject: s.subject_name || s.subject || '—',
          teacher: s.teacher_name || '—',
          room: s.room || '—',
          className: s.class_name || '—',
          week: s.week_type || 'both',
          cancelled: s.is_cancelled || false,
          replacedBy: s.replaced_by || undefined,
          replacedRoom: s.replaced_room || undefined,
        }));
        setLessons(lessonList);

        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        const current = lessonList.find(l => {
          const [startH, startM] = l.time.split('-')[0].split(':').map(Number);
          const [endH, endM] = l.time.split('-')[1].split(':').map(Number);
          const start = startH * 60 + startM;
          const end = endH * 60 + endM;
          return currentTime >= start && currentTime <= end && !l.cancelled;
        });
        setCurrentLesson(current || null);
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить расписание'))
      .finally(() => setLoading(false));
  }, []);

  const weekLabel = currentWeek === 'numerator' ? 'Числитель' : 'Знаменатель';

  const lessonsWithStatus = lessons.map(lesson => {
    const isCancelled = !!lesson.cancelled;
    return {
      ...lesson,
      isCancelled,
      displayTeacher: lesson.replacedBy || lesson.teacher,
      displayRoom: lesson.replacedRoom || lesson.room,
      displaySubject: lesson.cancelled ? lesson.subject + ' (отменён)' : lesson.subject,
    };
  });

  const handleBack = () => navigate('/dashboard/student');

  const minutesLeft = currentLesson ? (() => {
    const [, endTime] = currentLesson.time.split('-');
    const [endH, endM] = endTime.split(':').map(Number);
    const end = endH * 60 + endM;
    const current = new Date().getHours() * 60 + new Date().getMinutes();
    return Math.max(0, end - current);
  })() : null;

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Расписание уроков</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
              {lessons.length > 0 ? lessons[0].className : 'Класс'} • {weekLabel} • Время звонков по школе
            </p>
          </div>
          <button onClick={handleBack} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Назад
          </button>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '24px' }}>
          <span style={{
            padding: '6px 14px',
            backgroundColor: currentWeek === 'numerator' ? 'var(--accent-light)' : 'var(--bg-tertiary)',
            color: currentWeek === 'numerator' ? 'var(--accent)' : 'var(--text-secondary)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}>
            {weekLabel}
          </span>
          {currentLesson && (
            <div style={{
              padding: '6px 14px',
              backgroundColor: 'var(--success-light)',
              color: 'var(--success)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>Идёт урок:</span>
              <span>{currentLesson.displaySubject}</span>
              {minutesLeft !== null && (
                <span>до конца {minutesLeft} мин.</span>
              )}
            </div>
          )}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Время', 'Предмет', 'Учитель', 'Кабинет', 'Неделя', 'Статус'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lessonsWithStatus.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Расписание не найдено</td></tr>
              ) : (
                lessonsWithStatus.map((lesson, i) => {
                  const isCurrent = currentLesson?.id === lesson.id && !lesson.isCancelled;
                  return (
                    <tr key={i} style={{
                      borderBottom: '1px solid var(--border-color)',
                      backgroundColor: isCurrent ? 'var(--success-light)' : 'transparent',
                    }}>
                      <td style={{ padding: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>{lesson.time}</td>
                      <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{lesson.displaySubject}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{lesson.displayTeacher}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{lesson.displayRoom}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{lesson.week === 'both' ? 'Всегда' : lesson.week === 'numerator' ? 'Числитель' : 'Знаменатель'}</td>
                      <td style={{ padding: '16px' }}>
                        {lesson.isCancelled ? (
                          <span style={{ padding: '4px 10px', backgroundColor: 'var(--error-light)', color: 'var(--error)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>Отменён</span>
                        ) : isCurrent ? (
                          <span style={{ padding: '4px 10px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>Сейчас</span>
                        ) : (
                          <span style={{ padding: '4px 10px', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>Запланировано</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Быстрые действия</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/student/diary" className="btn btn-primary">Дневник</Link>
          <Link to="/dashboard/student/homework" className="btn btn-secondary">ДЗ</Link>
        </div>
      </section>
    </div>
  );
}
