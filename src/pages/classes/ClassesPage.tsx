import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface ClassRoom {
  id: string | number;
  name: string;
  schoolId: string | number;
  schoolName: string;
  grade: number;
  letter: string;
  classTeacher?: string;
  subjectTeachers: number;
  students: number;
}

export function ClassesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/classes')
      .then((data: any) => {
        const list = data.classes || [];
        setClasses(list.map((c: any) => ({
          id: c.id,
          name: c.name,
          schoolId: c.school_id,
          schoolName: c.school_name || '—',
          grade: c.grade,
          letter: c.letter,
          classTeacher: c.homeroom_teacher_name || '—',
          subjectTeachers: c.subject_teachers_count || 0,
          students: c.students_count || 0,
        })));
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить классы'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = classes.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.schoolName.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = () => navigate('/dashboard/classes/new');
  const handleEdit = (id: string | number) => navigate(`/dashboard/classes/${id}`);
  const handleAttachments = (id: string | number) => navigate(`/dashboard/classes/${id}/attachments`);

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Классы</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Список классов, классные руководители и привязки</p>
          </div>
          <button onClick={handleCreate} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Добавить класс
          </button>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Поиск по классу, школе или учителю..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: '400px' }}
          />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Класс', 'Школа', 'Классный руководитель', 'Предметных учителей', 'Ученики', 'Действия'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Классы не найдены</td></tr>
              ) : (
                filtered.map((cls) => (
                  <tr key={cls.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color var(--transition)' }}>
                    <td style={{ padding: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>{cls.name}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{cls.schoolName}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{cls.classTeacher || '—'}</td>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{cls.subjectTeachers}</td>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{cls.students}</td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button onClick={() => handleEdit(cls.id)} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>Редактировать</button>
                        <button onClick={() => handleAttachments(cls.id)} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>Привязки</button>
                        <Link to={`/dashboard/classes/${cls.id}`} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>Ученики</Link>
                      </div>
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
          <button onClick={handleCreate} className="btn btn-primary">Создать класс</button>
          <Link to="/dashboard/owner" className="btn btn-secondary">Вернуться в кабинет</Link>
        </div>
      </section>
    </div>
  );
}
