import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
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

export function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<{ title: string; value: string | number; change?: string; icon: React.ReactNode }[]>([]);
  const [todaySchedule, setTodaySchedule] = useState<any[]>([]);
  const [recentGrades, setRecentGrades] = useState<any[]>([]);
  const [homework, setHomework] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [gradesRes, homeworkRes, scheduleRes] = await Promise.all([
          getJSON('/grades?limit=4'),
          getJSON('/homework?limit=4'),
          getJSON('/schedule'),
        ]);

        const grades = gradesRes.grades || [];
        const hw = homeworkRes.homework || [];
        const scheduleData = scheduleRes.schedule || [];

        setRecentGrades(grades);
        setHomework(hw);
        setTodaySchedule(scheduleData);

        const avg = grades.length > 0 ? (grades.reduce((sum: number, g: any) => sum + g.value, 0) / grades.length).toFixed(1) : '—';
        const fives = grades.filter((g: any) => g.value === 5).length;
        const twos = grades.filter((g: any) => g.value === 2).length;
        const absencesCount = grades.filter((g: any) => g.is_absent).length;

        setStats([
          { title: 'Средний балл', value: avg, change: avg !== '—' ? 'Цель: 4.5' : '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> },
          { title: 'Пятёрок', value: fives, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> },
          { title: 'Двоек', value: twos, change: twos === 0 ? 'Отлично!' : '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> },
          { title: 'Пропусков', value: absencesCount, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> },
        ]);
      } catch (err: any) {
        setError(err.message || 'Не удалось загрузить данные');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.id]);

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Дневник ученика</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Ваши оценки, расписание и домашние задания</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          {stats.map((stat, i) => <StatCard key={i} {...stat} />)}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Расписание на сегодня</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)', padding: '4px 10px', borderRadius: 'var(--radius-sm)' }}>Числитель</span>
          </div>
          <div style={{ padding: '0 20px 20px' }}>
            {todaySchedule.length > 0 ? (
              todaySchedule.map((lesson, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px 0', borderBottom: i < todaySchedule.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <div style={{ width: '100px', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{lesson.time || '—'}</div>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{lesson.subject_name || lesson.subject || '—'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{lesson.teacher_name || '—'} • Каб. {lesson.room || '—'}</div>
                    </div>
                    {lesson.has_homework && (
                      <span style={{ padding: '2px 8px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>ДЗ</span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>Расписание не найдено</p>
            )}
          </div>
        </section>

        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Последние оценки</h3>
            <Link to="/dashboard/student/grades" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все</Link>
          </div>
          <div style={{ padding: '0 20px 20px' }}>
            {recentGrades.length > 0 ? (
              recentGrades.map((g, i) => (
                <div key={g.id || i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: i < recentGrades.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{g.subject}</span>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: '32px', height: '32px', borderRadius: '50%',
                        backgroundColor: g.value >= 4 ? 'var(--success-light)' : g.value === 3 ? 'var(--accent-light)' : 'var(--error-light)',
                        color: g.value >= 4 ? 'var(--success)' : g.value === 3 ? 'var(--accent)' : 'var(--error)',
                        fontWeight: 700, fontSize: '1rem'
                      }}>
                        {g.value}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>{g.comment || '—'} • {g.created_at ? new Date(g.created_at).toLocaleDateString('ru-RU') : '—'}</div>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>Оценок не найдено</p>
            )}
          </div>
        </section>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Домашние задания</h3>
            <Link to="/dashboard/student/homework" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все</Link>
          </div>
          <div style={{ padding: '0 20px 20px' }}>
            {homework.length > 0 ? (
              homework.map((hw, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '12px 0', borderBottom: i < homework.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{hw.subject_name || hw.title || '—'}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{hw.description || hw.title || '—'}</div>
                  </div>
                  <span style={{
                    padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600,
                    backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', whiteSpace: 'nowrap'
                  }}>
                    {hw.deadline || '—'}
                  </span>
                </div>
              ))
            ) : (
              <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>Домашних заданий не найдено</p>
            )}
          </div>
        </section>
      </div>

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
