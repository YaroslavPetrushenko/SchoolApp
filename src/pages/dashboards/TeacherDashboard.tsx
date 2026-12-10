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

export function TeacherDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<{ title: string; value: string | number; change?: string; icon: React.ReactNode }[]>([]);
  const [myClasses, setMyClasses] = useState<any[]>([]);
  const [absences, setAbsences] = useState<any[]>([]);
  const [homework, setHomework] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [classesRes, absencesRes, homeworkRes] = await Promise.all([
          getJSON('/classes'),
          getJSON('/absences'),
          getJSON('/homework?limit=3'),
        ]);

        const classes = classesRes.classes || [];
        const teacherClasses = classes.filter((c: any) => c.homeroom_teacher_id === user?.id || c.created_by === user?.id);
        const absences = absencesRes.absences || [];
        const hw = homeworkRes.homework || [];

        setMyClasses(teacherClasses);
        setAbsences(absences.filter((a: any) => !a.is_confirmed));
        setHomework(hw);

        const totalStudents = teacherClasses.reduce((sum: number, c: any) => sum + (c.students_count || 0), 0);
        const totalGrades = teacherClasses.reduce((sum: number, c: any) => sum + (c.grades_count || 0), 0);

        setStats([
          { title: 'Моих классов', value: teacherClasses.length, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg> },
          { title: 'Учеников', value: totalStudents, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg> },
          { title: 'Оценок (неделя)', value: totalGrades, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> },
          { title: 'Средний балл классов', value: '—', change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Журнал учителя</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Ваши классы, оценки и домашние задания</p>
          </div>
          <Link to="/dashboard/teacher/grades/new" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Поставить оценку
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          {stats.map((stat, i) => <StatCard key={i} {...stat} />)}
        </div>
      </section>

      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>Мои классы</h2>
          <Link to="/dashboard/teacher/schedule" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>Расписание</Link>
        </div>

        {myClasses.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p>Классы не найдены</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {myClasses.map((cls, i) => (
              <div key={cls.id || i} style={{
                padding: '20px',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cls.name}</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{cls.students_count || 0} учеников</span>
                </div>
                <div style={{ display: 'flex', gap: '24px', marginBottom: '16px' }}>
                  <div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '2px' }}>Средний балл</p>
                    <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{cls.avg_grade || '—'}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '2px' }}>Ближайший урок</p>
                    <p style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--accent)' }}>{cls.next_lesson || '—'}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Link to={`/dashboard/teacher/grades?class=${cls.id}`} className="btn btn-secondary" style={{ flex: 1, fontSize: '0.85rem' }}>Оценки</Link>
                  <Link to={`/dashboard/teacher/homework?class=${cls.id}`} className="btn btn-ghost" style={{ flex: 1, fontSize: '0.85rem' }}>ДЗ</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Больные ученики</h3>
          </div>
          <div style={{ padding: '0 20px 20px' }}>
            {absences.length > 0 ? (
              absences.map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: i < absences.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <div>
                    <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{s.student_name || '—'}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.class_name || '—'} • болеет {s.days_overdue || '1'} дн.</div>
                  </div>
                  <span style={{ padding: '4px 8px', backgroundColor: 'var(--error-light)', color: 'var(--error)', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 500 }}>Не ставить оценки</span>
                </div>
              ))
            ) : (
              <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>Никто не болеет</p>
            )}
          </div>
        </section>

        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Ближайшие ДЗ</h3>
            <Link to="/dashboard/teacher/homework" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все</Link>
          </div>
          <div style={{ padding: '0 20px 20px' }}>
            {homework.length > 0 ? (
              homework.map((hw, i) => (
                <div key={i} style={{ padding: '12px 0', borderBottom: i < homework.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{hw.subject || hw.title || '—'} ({hw.class_name || '—'})</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>{hw.description || hw.title || '—'}</div>
                    </div>
                    <span style={{
                      padding: '4px 10px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)',
                      borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap'
                    }}>
                      {hw.deadline || '—'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>ДЗ не найдено</p>
            )}
          </div>
        </section>
      </div>

      <section>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Быстрые действия</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/teacher/grades/new" className="btn btn-primary">Поставить оценки</Link>
          <Link to="/dashboard/teacher/homework/new" className="btn btn-secondary">Выставить ДЗ классу</Link>
          <Link to="/dashboard/teacher/attendance" className="btn btn-secondary">Посещаемость</Link>
          <Link to="/dashboard/teacher/chat" className="btn btn-secondary">Чат с классами</Link>
          <Link to="/dashboard/teacher/schedule" className="btn btn-secondary">Расписание</Link>
        </div>
      </section>
    </div>
  );
}
