import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface AttachmentRow {
  id: string | number;
  studentName: string;
  parentName: string;
  parentEmail: string;
  classTeacher: string;
  subjectTeachers: string[];
}

export function AttachmentsPage() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [attachments, setAttachments] = useState<AttachmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadClass = async () => {
      if (!classId) return;
      try {
        const [classRes, studentsRes] = await Promise.all([
          getJSON(`/classes/${classId}`),
          getJSON('/users?role=student'),
        ]);

        const classInfo = classRes.class || {};
        const students = studentsRes.users || [];

        // Build attachments from students in this class
        const attachmentsList: AttachmentRow[] = students.map((s: any) => ({
          id: s.id,
          studentName: s.full_name || '—',
          parentName: s.parent_name || '—',
          parentEmail: s.parent_email || '—',
          classTeacher: classInfo.homeroom_teacher_name || '—',
          subjectTeachers: s.subjects || [],
        }));

        setAttachments(attachmentsList);
      } catch (err: any) {
        setError(err.message || 'Не удалось загрузить привязки');
      } finally {
        setLoading(false);
      }
    };

    loadClass();
  }, [classId]);

  const filtered = attachments.filter(a =>
    a.studentName.toLowerCase().includes(search.toLowerCase()) ||
    a.parentName.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddStudent = () => navigate(`/dashboard/classes/${classId}/students/new`);
  const handleAddTeacher = () => navigate(`/dashboard/classes/${classId}/teachers/new`);
  const handleBack = () => navigate('/dashboard/classes');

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
          <button onClick={handleBack} className="btn btn-primary">Назад к классам</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Привязки класса {classId || '9А'}</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Ученики, классный руководитель, предметные учителя, родители</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={handleBack} className="btn btn-secondary" style={{ padding: '10px 16px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              Назад к классам
            </button>
            <button onClick={handleAddStudent} className="btn btn-primary" style={{ padding: '10px 16px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Ученика
            </button>
            <button onClick={handleAddTeacher} className="btn btn-secondary" style={{ padding: '10px 16px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M9 11l3-3 3 3"/></svg>
              Учителя
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Поиск по ученику или родителю..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: '400px' }}
          />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Ученик', 'Родитель', 'Email родителя', 'Классный руководитель', 'Предметные учителя', 'Действия'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Привязки не найдены</td></tr>
              ) : (
                filtered.map((a) => (
                  <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color var(--transition)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{a.studentName}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{a.parentName}</td>
                    <td style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{a.parentEmail}</td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 10px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)',
                        borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600
                      }}>
                        {a.classTeacher}
                      </span>
                    </td>
                    <td style={{ padding: '16px', fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {a.subjectTeachers.map((subject, j) => (
                          <span key={j} style={{
                            padding: '2px 6px', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)',
                            borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', whiteSpace: 'nowrap'
                          }}>
                            {subject}
                          </span>
                        ))}
                        {a.subjectTeachers.length === 0 && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <Link to={`/dashboard/classes/${classId}/students/${a.id}`} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '0.75rem', color: 'var(--accent)' }}>
                          Редактировать
                        </Link>
                        <button className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Посмотреть родителя</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--border-color)' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Структура привязок</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>Ученик → Класс</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.4 }}>
              Каждый ученик привязан к одному классу. Класс определяет расписание и оценки.
            </p>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>С</div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>привязан к</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>Кл</div>
            </div>
          </div>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>Классный руководитель</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.4 }}>
              Один класс — один классный руководитель. Ведёт журнал, ставит посещаемость.
            </p>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>Кл</div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>ведёт</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>С</div>
            </div>
          </div>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>Предметные учителя</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.4 }}>
              Разные учителя ведут разные предметы в одном классе.
            </p>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--text-secondary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>П</div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>преподаёт</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>Кл</div>
            </div>
          </div>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>Родитель → Ребёнок</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.4 }}>
              Родитель привязан к школьнику. Видит оценки, расписание, счета своего ребёнка.
            </p>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--error-light)', color: 'var(--error)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>Р</div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>привязан к</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>С</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
