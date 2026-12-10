import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface School {
  id: string | number;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  director?: string;
  students: number;
  status: 'active' | 'pending';
  created: string;
}

export function SchoolsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/schools')
      .then((data: any) => {
        const list = data.schools || [];
        setSchools(list.map((s: any) => ({
          id: s.id,
          name: s.name,
          address: s.address || '',
          phone: s.phone || '',
          email: s.email || '',
          director: s.director_name || '—',
          students: s.students_count || 0,
          status: s.is_active ? 'active' : 'pending',
          created: s.created_at ? new Date(s.created_at).toLocaleDateString('ru-RU') : '—',
        })));
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить школы'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = schools.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.director && s.director.toLowerCase().includes(search.toLowerCase()))
  );

  const handleCreate = () => navigate('/dashboard/schools/new');
  const handleEdit = (id: string | number) => navigate(`/dashboard/schools/${id}`);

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Школы</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Список школ и управление ими</p>
          </div>
          <button onClick={handleCreate} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Добавить школу
          </button>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Поиск по названию или директору..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: '400px' }}
          />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Школа', 'Адрес', 'Телефон', 'Директор', 'Ученики', 'Статус', 'Создана', 'Действия'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Школ не найдено</td></tr>
              ) : (
                filtered.map((school) => (
                  <tr key={school.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color var(--transition)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{school.name}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{school.address || '—'}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{school.phone || '—'}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{school.director || '—'}</td>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{school.students}</td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600,
                        backgroundColor: school.status === 'active' ? 'var(--success-light)' : 'var(--accent-light)',
                        color: school.status === 'active' ? 'var(--success)' : 'var(--accent)',
                      }}>
                        {school.status === 'active' ? 'Активна' : 'На модерации'}
                      </span>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{school.created}</td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={() => handleEdit(school.id)} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>Редактировать</button>
                        {school.status === 'pending' && (
                          <button className="btn btn-primary" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>Активировать</button>
                        )}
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
          <button onClick={handleCreate} className="btn btn-primary">Создать школу</button>
          <Link to="/dashboard/owner" className="btn btn-secondary">Вернуться в кабинет</Link>
        </div>
      </section>
    </div>
  );
}
