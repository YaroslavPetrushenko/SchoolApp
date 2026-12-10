import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON, postJSON, delJSON, patchJSON } from '../../utils/api';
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
      borderLeft: '4px solid var(--accent)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{title}</p>
          <p style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{value}</p>
          {change && <p style={{ fontSize: '0.8rem', color: 'var(--success)', marginTop: '8px', fontWeight: 600 }}>{change}</p>}
        </div>
        <div style={{
          width: '56px', height: '56px', borderRadius: 'var(--radius-lg)',
          backgroundColor: 'var(--accent-light)', color: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}>
          {icon}
        </div>
      </div>
    </div>
  );
}

const ROLE_LABELS: Record<string, string> = {
  owner: 'Владелец',
  director: 'Директор',
  teacher: 'Учитель',
  student: 'Ученик',
  parent: 'Родитель',
  accountant: 'Бухгалтер',
  admin: 'Админ',
};

const ROLE_COLORS: Record<string, string> = {
  owner: 'var(--accent)',
  director: 'var(--success)',
  teacher: 'var(--text-primary)',
  student: 'var(--text-secondary)',
  parent: 'var(--text-secondary)',
  accountant: 'var(--text-secondary)',
  admin: 'var(--error)',
};

export function AdminDashboard() {
  const [stats, setStats] = useState<{ title: string; value: string | number; change?: string; icon: React.ReactNode }[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createForm, setCreateForm] = useState({ email: '', full_name: '', password: '', role: 'student' as any, subject: '', student_id: undefined as any });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');
  const [subjects, setSubjects] = useState<any[]>([]);
  const [subjectSearch, setSubjectSearch] = useState('');
  const [subjectDropdownOpen, setSubjectDropdownOpen] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentDropdownOpen, setStudentDropdownOpen] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [editForm, setEditForm] = useState({ email: '', full_name: '', role: 'student' as any, is_active: true });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');
  const [createSchoolForm, setCreateSchoolForm] = useState({ name: '', address: '', phone: '', email: '' });
  const [schoolLoading, setSchoolLoading] = useState(false);
  const [schoolError, setSchoolError] = useState('');
  const [schoolSuccess, setSchoolSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [schoolsRes, usersRes, subjectsRes] = await Promise.all([
          getJSON('/schools'),
          getJSON('/users'),
          getJSON('/subjects'),
        ]);

        const schoolsData = schoolsRes.schools || [];
        const usersData = usersRes.users || [];
        const subjectsData = subjectsRes.subjects || [];

        setSchools(schoolsData);
        setUsers(usersData);
        setSubjects(subjectsData);
        setStudents(usersData.filter((u: any) => u.role === 'student'));

        const activeSchools = schoolsData.filter((s: any) => s.is_active).length;
        const activeUsers = usersData.filter((u: any) => u.is_active !== false).length;
        const teachersCount = usersData.filter((u: any) => u.role === 'teacher').length;
        const studentsCount = usersData.filter((u: any) => u.role === 'student').length;

        setStats([
          { title: 'Всего школ', value: schoolsData.length, change: activeSchools + ' активных', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="28" height="28"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg> },
          { title: 'Всего пользователей', value: usersData.length, change: activeUsers + ' активных', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="28" height="28"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
          { title: 'Учителей', value: teachersCount, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="28" height="28"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
          { title: 'Учеников', value: studentsCount, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="28" height="28"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> },
        ]);
      } catch (err: any) {
        setError(err.message || 'Не удалось загрузить данные');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCreateUser = async () => {
    setCreateError('');
    setCreateSuccess('');

    if (!createForm.email || !createForm.password || !createForm.full_name) {
      setCreateError('Заполните все поля');
      return;
    }

    if (createForm.password.length < 6) {
      setCreateError('Пароль должен быть не менее 6 символов');
      return;
    }

    setCreateLoading(true);

    try {
      await postJSON('/users', {
        email: createForm.email,
        password: createForm.password,
        role: createForm.role,
        full_name: createForm.full_name,
        subject: createForm.role === 'teacher' ? createForm.subject : undefined,
        student_id: createForm.role === 'parent' ? createForm.student_id : undefined,
      });
      setCreateSuccess('Пользователь создан успешно');
      setCreateForm({ email: '', full_name: '', password: '', role: 'student' as any, subject: '', student_id: undefined });
      setSubjectSearch('');
      setSubjectDropdownOpen(false);
      const usersRes = await getJSON('/users');
      setUsers(usersRes.users || []);
    } catch (err: any) {
      setCreateError(err instanceof Error ? err.message : 'Не удалось создать пользователя');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!confirm('Удалить пользователя?')) return;
    try {
      await delJSON(`/users/${id}`);
      setUsers(users.filter(u => u.id !== id));
    } catch (err: any) {
      setError(err.message || 'Не удалось удалить пользователя');
    }
  };

  const handleCreateSchool = async () => {
    setSchoolError('');
    setSchoolSuccess('');

    if (!createSchoolForm.name) {
      setSchoolError('Название школы обязательно');
      return;
    }

    setSchoolLoading(true);

    try {
      const usersRes = await getJSON('/users');
      const owner = usersRes.users.find((u: any) => u.role === 'owner');

      if (!owner) {
        setSchoolError('Владелец не найден. Сначала создайте пользователя с ролью Владелец.');
        return;
      }

      await postJSON('/schools', {
        name: createSchoolForm.name,
        address: createSchoolForm.address || undefined,
        phone: createSchoolForm.phone || undefined,
        email: createSchoolForm.email || undefined,
        owner_id: owner.id,
      });
      setSchoolSuccess('Школа создана успешно');
      setCreateSchoolForm({ name: '', address: '', phone: '', email: '' });
      const schoolsRes = await getJSON('/schools');
      setSchools(schoolsRes.schools || []);
    } catch (err: any) {
      setSchoolError(err instanceof Error ? err.message : 'Не удалось создать школу');
    } finally {
      setSchoolLoading(false);
    }
  };

  const handleDeleteSchool = async (id: number) => {
    if (!confirm('Удалить школу?')) return;
    try {
      await delJSON(`/schools/${id}`);
      setSchools(schools.filter(s => s.id !== id));
    } catch (err: any) {
      setError(err.message || 'Не удалось удалить школу');
    }
  };

  const handleEditUser = (user: any) => {
    setEditUser(user);
    setEditForm({
      email: user.email || '',
      full_name: user.full_name || '',
      role: user.role || 'student',
      is_active: user.is_active !== false,
    });
    setEditError('');
    setEditSuccess('');
  };

  const handleSaveEdit = async () => {
    if (!editUser) return;
    setEditError('');
    setEditSuccess('');

    if (!editForm.email || !editForm.full_name) {
      setEditError('Заполните все поля');
      return;
    }

    setEditLoading(true);

    try {
      await patchJSON(`/users/${editUser.id}`, {
        email: editForm.email,
        full_name: editForm.full_name,
        role: editForm.role,
        is_active: editForm.is_active,
      });
      setEditSuccess('Пользователь обновлён');

      // Reload users list
      const usersRes = await getJSON('/users');
      setUsers(usersRes.users || []);
      setEditUser(null);
      setEditForm({ email: '', full_name: '', role: 'student' as any, is_active: true });
    } catch (err: any) {
      setEditLoading(false);
      setEditError(err instanceof Error ? err.message : 'Не удалось обновить пользователя');
    } finally {
      setEditLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditUser(null);
    setEditForm({ email: '', full_name: '', role: 'student' as any, is_active: true });
    setEditError('');
    setEditSuccess('');
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
        <div style={{ width: '48px', height: '48px', border: '4px solid var(--border-color)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center', padding: '48px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-xl)', maxWidth: '500px' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="48" height="48" style={{ marginBottom: '16px', color: 'var(--error)' }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <p style={{ color: 'var(--error)', marginBottom: '16px', fontSize: '1.1rem', fontWeight: 600 }}>{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary" style={{ padding: '10px 24px' }}>Попробовать снова</button>
        </div>
      </div>
    );
  }

  const filteredSubjects = subjects.filter(s => s.name.toLowerCase().includes(subjectSearch.toLowerCase()));
  const filteredStudents = students.filter(s => (s.full_name || s.email).toLowerCase().includes(studentSearch.toLowerCase()));

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        padding: '16px 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: 'var(--radius-lg)',
            backgroundColor: 'var(--accent-light)', color: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.25rem'
          }}>
            A
          </div>
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>SchoolApp Admin</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Система управления школой</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/dashboard/profile" style={{
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            textDecoration: 'none',
            padding: '6px 12px',
            borderRadius: 'var(--radius-md)',
            transition: 'all 0.2s',
          }}>Профиль</Link>
          <button onClick={() => { /* logout */ }} className="btn btn-secondary" style={{ padding: '8px 16px' }}>Выйти</button>
        </div>
      </header>

      <div style={{ flex: 1, padding: '32px', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        {/* Welcome */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px', letterSpacing: '-0.5px' }}>Панель администратора</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>Полный контроль над системой: пользователи, школы, классы, роли и настройки</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '40px' }}>
          {stats.map((stat, i) => <StatCard key={i} {...stat} />)}
        </div>

        {/* Quick actions */}
        <section style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Быстрые действия</h2>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button onClick={() => setCreateForm({ ...createForm, role: 'owner' })} className="btn btn-primary" style={{ padding: '12px 24px', fontWeight: 600 }}>
              Создать владельца
            </button>
            <button onClick={() => setCreateForm({ ...createForm, role: 'director' })} className="btn btn-primary" style={{ padding: '12px 24px', fontWeight: 600 }}>
              Создать директора
            </button>
            <button onClick={() => setCreateForm({ ...createForm, role: 'teacher' })} className="btn btn-primary" style={{ padding: '12px 24px', fontWeight: 600 }}>
              Создать учителя
            </button>
            <button onClick={() => setCreateForm({ ...createForm, role: 'admin' })} className="btn btn-secondary" style={{ padding: '12px 24px', fontWeight: 600 }}>
              Создать админа
            </button>
          </div>
        </section>

        {/* Create user */}
        <section style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Создание пользователя</h2>
          </div>
          <div style={{
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-xl)',
            padding: '32px',
            maxWidth: '560px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
          }}>
            {createError && (
              <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: 'var(--error-light)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>{createError}</div>
            )}
            {createSuccess && (
              <div style={{ marginBottom: '24px', padding: '12px 16px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>{createSuccess}</div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div className="form-group">
                <label htmlFor="createEmail" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Email</label>
                <input
                  id="createEmail"
                  className="form-input"
                  placeholder="ivan@school.ru"
                  value={createForm.email}
                  onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                  required
                  autoComplete="email"
                />
              </div>
              <div className="form-group">
                <label htmlFor="createRole" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Роль</label>
                <select
                  id="createRole"
                  className="form-input"
                  value={createForm.role}
                  onChange={e => setCreateForm({ ...createForm, role: e.target.value as any, subject: '', student_id: undefined })}
                  required
                >
                  <option value="owner">Владелец</option>
                  <option value="director">Директор</option>
                  <option value="teacher">Учитель</option>
                  <option value="student">Ученик</option>
                  <option value="parent">Родитель</option>
                  <option value="accountant">Бухгалтер</option>
                  <option value="admin">Админ</option>
                </select>
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label htmlFor="createName" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>ФИО</label>
              <input
                id="createName"
                className="form-input"
                placeholder="Иван Иванов"
                value={createForm.full_name}
                onChange={e => setCreateForm({ ...createForm, full_name: e.target.value })}
                required
                autoComplete="name"
              />
            </div>
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label htmlFor="createPassword" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Пароль</label>
              <input
                id="createPassword"
                className="form-input"
                placeholder="••••••••"
                type="password"
                value={createForm.password}
                onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
                required
                autoComplete="new-password"
                minLength={6}
              />
              <span className="form-hint" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>Не менее 6 символов</span>
            </div>
            {createForm.role === 'teacher' && (
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label htmlFor="createSubject" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Предмет (для учителя)</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    id="createSubject"
                    className="form-input"
                    placeholder="Поиск предмета..."
                    value={subjectSearch}
                    onChange={e => { setSubjectSearch(e.target.value); setSubjectDropdownOpen(true); }}
                    onFocus={() => setSubjectDropdownOpen(true)}
                    autoComplete="off"
                  />
                  {subjectDropdownOpen && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      marginTop: '4px',
                      maxHeight: '240px',
                      overflowY: 'auto',
                      zIndex: 100,
                      boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
                    }}>
                      {filteredSubjects.length === 0 ? (
                        <div style={{ padding: '10px 14px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Предметы не найдены</div>
                      ) : (
                        filteredSubjects.map(s => (
                          <div
                            key={s.id}
                            onClick={() => {
                              setCreateForm({ ...createForm, subject: s.name });
                              setSubjectSearch(s.name);
                              setSubjectDropdownOpen(false);
                            }}
                            style={{ padding: '10px 14px', fontSize: '0.9rem', color: 'var(--text-primary)', cursor: 'pointer', borderBottom: '1px solid var(--border-color)' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            {s.name}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
                {createForm.subject && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--success)', marginTop: '4px', fontWeight: 600 }}>Выбран: {createForm.subject}</p>
                )}
              </div>
            )}
            {createForm.role === 'parent' && (
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label htmlFor="createStudent" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Ученик (ребёнок)</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    id="createStudent"
                    className="form-input"
                    placeholder="Поиск ученика..."
                    value={studentSearch}
                    onChange={e => { setStudentSearch(e.target.value); setStudentDropdownOpen(true); }}
                    onFocus={() => setStudentDropdownOpen(true)}
                    autoComplete="off"
                  />
                  {studentDropdownOpen && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      marginTop: '4px',
                      maxHeight: '240px',
                      overflowY: 'auto',
                      zIndex: 100,
                      boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
                    }}>
                      {filteredStudents.length === 0 ? (
                        <div style={{ padding: '10px 14px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Ученики не найдены</div>
                      ) : (
                        filteredStudents.map(s => (
                          <div
                            key={s.id}
                            onClick={() => {
                              setCreateForm({ ...createForm, student_id: s.id });
                              setStudentSearch(s.full_name || s.email);
                              setStudentDropdownOpen(false);
                            }}
                            style={{ padding: '10px 14px', fontSize: '0.9rem', color: 'var(--text-primary)', cursor: 'pointer', borderBottom: '1px solid var(--border-color)' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            {s.full_name || s.email}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
                {createForm.student_id && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--success)', marginTop: '4px', fontWeight: 600 }}>Выбран ученик</p>
                )}
              </div>
            )}
            <button onClick={handleCreateUser} className="btn btn-primary" disabled={createLoading} style={{ width: '100%', padding: '12px 24px', fontWeight: 600, fontSize: '1rem' }}>
              {createLoading ? 'Создание...' : 'Создать пользователя'}
            </button>
          </div>
        </section>

        {/* Schools */}
        <section style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Школы в системе</h2>
          </div>
          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Создать школу</h3>
            {schoolError && (
              <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: 'var(--error-light)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>{schoolError}</div>
            )}
            {schoolSuccess && (
              <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>{schoolSuccess}</div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div className="form-group">
                <label htmlFor="schoolName" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Название школы</label>
                <input
                  id="schoolName"
                  className="form-input"
                  placeholder="Школа №1"
                  value={createSchoolForm.name}
                  onChange={e => setCreateSchoolForm({ ...createSchoolForm, name: e.target.value })}
                  required
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label htmlFor="schoolAddress" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Адрес</label>
                <input
                  id="schoolAddress"
                  className="form-input"
                  placeholder="ул. Ленина, 1"
                  value={createSchoolForm.address}
                  onChange={e => setCreateSchoolForm({ ...createSchoolForm, address: e.target.value })}
                  autoComplete="off"
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div className="form-group">
                <label htmlFor="schoolPhone" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Телефон</label>
                <input
                  id="schoolPhone"
                  className="form-input"
                  placeholder="+7-999-123-45-67"
                  value={createSchoolForm.phone}
                  onChange={e => setCreateSchoolForm({ ...createSchoolForm, phone: e.target.value })}
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label htmlFor="schoolEmail" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Email</label>
                <input
                  id="schoolEmail"
                  className="form-input"
                  placeholder="school@example.com"
                  value={createSchoolForm.email}
                  onChange={e => setCreateSchoolForm({ ...createSchoolForm, email: e.target.value })}
                  autoComplete="email"
                />
              </div>
            </div>
            <button onClick={handleCreateSchool} className="btn btn-primary" disabled={schoolLoading} style={{ padding: '12px 24px', fontWeight: 600 }}>
              {schoolLoading ? 'Создание...' : 'Создать школу'}
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                  {['Школа', 'Владелец', 'Директор', 'Ученики', 'Статус', 'Создана', 'Действия'].map((h, i) => (
                    <th key={i} style={{ padding: '14px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schools.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>Школ не найдено</td></tr>
                ) : (
                  schools.map((school) => (
                    <tr key={school.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>{school.name}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{school.owner_name || '—'}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{school.director_name || '—'}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{school.students_count || 0}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{
                          padding: '6px 12px', borderRadius: 'var(--radius-md)', fontSize: '0.75rem', fontWeight: 600,
                          backgroundColor: school.is_active ? 'var(--success-light)' : 'var(--accent-light)',
                          color: school.is_active ? 'var(--success)' : 'var(--accent)',
                        }}>
                          {school.is_active ? 'Активна' : 'На модерации'}
                        </span>
                      </td>
                      <td style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{school.created_at ? new Date(school.created_at).toLocaleDateString('ru-RU') : '—'}</td>
                      <td style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <Link to={`/dashboard/admin/schools/${school.id}`} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.8rem' }}>Открыть</Link>
                          {!school.is_active && (
                            <button className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '0.8rem' }}>Активировать</button>
                          )}
                          <button onClick={() => handleDeleteSchool(school.id)} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.8rem', color: 'var(--error)' }}>Удалить</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Users */}
        <section style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Пользователи системы</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                  {['Email', 'Имя', 'Роль', 'Школа', 'Статус', 'Действия'].map((h, i) => (
                    <th key={i} style={{ padding: '14px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>Пользователей не найдено</td></tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>{u.email}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{u.full_name || '—'}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{
                          padding: '6px 12px', borderRadius: 'var(--radius-md)', fontSize: '0.7rem', fontWeight: 600,
                          backgroundColor: `${ROLE_COLORS[u.role]}20`, color: ROLE_COLORS[u.role],
                        }}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{u.school_name || '—'}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{
                          padding: '6px 12px', borderRadius: 'var(--radius-md)', fontSize: '0.75rem', fontWeight: 600,
                          backgroundColor: u.is_active !== false ? 'var(--success-light)' : 'var(--error-light)',
                          color: u.is_active !== false ? 'var(--success)' : 'var(--error)',
                        }}>
                          {u.is_active !== false ? 'Активен' : 'Заблокирован'}
                        </span>
                      </td>
                      <td style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => handleEditUser(u)} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.8rem' }}>Редактировать</button>
    <button onClick={() => handleDeleteUser(u.id)} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.8rem', color: 'var(--error)' }}>Удалить</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Edit user modal */}
        {editUser && (
          <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000,
          }}>
            <div style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-xl)',
              padding: '32px',
              maxWidth: '480px',
              width: '90%',
              boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Редактирование пользователя</h2>
                <button onClick={handleCancelEdit} className="btn btn-ghost" style={{ padding: '6px 12px' }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>

              {editError && (
                <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: 'var(--error-light)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>{editError}</div>
              )}
              {editSuccess && (
                <div style={{ marginBottom: '24px', padding: '12px 16px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>{editSuccess}</div>
              )}

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label htmlFor="editEmail" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Email</label>
                <input
                  id="editEmail"
                  className="form-input"
                  placeholder="ivan@school.ru"
                  value={editForm.email}
                  onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label htmlFor="editName" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>ФИО</label>
                <input
                  id="editName"
                  className="form-input"
                  placeholder="Иван Иванов"
                  value={editForm.full_name}
                  onChange={e => setEditForm({ ...editForm, full_name: e.target.value })}
                  required
                  autoComplete="name"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label htmlFor="editRole" className="form-label" style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Роль</label>
                <select
                  id="editRole"
                  className="form-input"
                  value={editForm.role}
                  onChange={e => setEditForm({ ...editForm, role: e.target.value as any })}
                  required
                >
                  <option value="owner">Владелец</option>
                  <option value="director">Директор</option>
                  <option value="teacher">Учитель</option>
                  <option value="student">Ученик</option>
                  <option value="parent">Родитель</option>
                  <option value="accountant">Бухгалтер</option>
                  <option value="admin">Админ</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Статус</label>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="editStatus"
                      value="true"
                      checked={editForm.is_active}
                      onChange={() => setEditForm({ ...editForm, is_active: true })}
                    />
                    <span>Активен</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="editStatus"
                      value="false"
                      checked={!editForm.is_active}
                      onChange={() => setEditForm({ ...editForm, is_active: false })}
                    />
                    <span>Заблокирован</span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={handleCancelEdit} className="btn btn-ghost" style={{ padding: '10px 20px', flex: 1 }}>Отмена</button>
                <button onClick={handleSaveEdit} className="btn btn-primary" disabled={editLoading} style={{ padding: '10px 20px', flex: 1 }}>
                  {editLoading ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
