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

export function ParentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<{ title: string; value: string | number; change?: string; icon: React.ReactNode }[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [recentGrades, setRecentGrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [paymentsRes, gradesRes] = await Promise.all([
          getJSON('/payments'),
          getJSON('/grades?limit=4'),
        ]);

        const payments = paymentsRes.payments || [];
        const grades = gradesRes.grades || [];

        // Build children list from payments
        const childrenMap: Record<string, any> = {};
        payments.forEach((p: any) => {
          const key = p.student_id;
          if (!childrenMap[key]) {
            childrenMap[key] = {
              name: p.student_name,
              class: p.class_name || '—',
              grades: [],
              payments: [],
            };
          }
          childrenMap[key].payments.push(p);
        });

        // Add grades to children
        grades.forEach((g: any) => {
          const key = g.student_id;
          if (childrenMap[key]) {
            childrenMap[key].grades.push(g);
          } else {
            childrenMap[key] = {
              name: g.student_name,
              class: g.class_name || '—',
              grades: [g],
              payments: [],
            };
          }
        });

        const childrenList = Object.values(childrenMap);
        const totalPending = payments.filter((p: any) => p.status === 'pending').reduce((sum: number, p: any) => sum + Number(p.amount), 0);
        const allGrades = grades.flat();
        const avgGrade = allGrades.length > 0 ? (allGrades.reduce((sum: number, g: any) => sum + g.value, 0) / allGrades.length).toFixed(1) : '—';

        setChildren(childrenList);
        setInvoices(payments);
        setRecentGrades(grades.slice(0, 4));

        setStats([
          { title: 'Детей в школе', value: childrenList.length, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
          { title: 'Средний балл (старший)', value: avgGrade, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> },
          { title: 'К оплате', value: totalPending.toLocaleString('ru-RU') + ' ₽', change: 'Пending', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> },
          { title: 'Новых сообщений', value: 0, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> },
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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Кабинет родителя</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Оценки, расписание и счета ваших детей</p>
          </div>
          <button className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--error-light)', color: 'var(--error)', border: '1px solid var(--error)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            Мой ребёнок болеет
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          {stats.map((stat, i) => <StatCard key={i} {...stat} />)}
        </div>
      </section>

      <section style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Ваши дети</h2>
        {children.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p>Дети не найдены</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {children.map((child, i) => {
              const childGrades = child.grades || [];
              const grades5 = childGrades.filter((g: any) => g.value === 5).length;
              const grades2 = childGrades.filter((g: any) => g.value === 2).length;
              const avgGrade = childGrades.length > 0 ? (childGrades.reduce((sum: number, g: any) => sum + g.value, 0) / childGrades.length).toFixed(1) : '—';
              return (
                <div key={child.name + i} style={{
                  padding: '20px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{child.name}</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{child.class} • Урок: —</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '2px' }}>Средний балл</p>
                      <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{avgGrade}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '24px', marginBottom: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success)' }}>{grades5}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Пятёрок</p>
                    </div>
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      <p style={{ fontSize: '1.25rem', fontWeight: 700, color: grades2 > 0 ? 'var(--error)' : 'var(--success)' }}>{grades2}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Двоек</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Link to={`/dashboard/parent/grades?child=${child.name}`} className="btn btn-secondary" style={{ flex: 1, fontSize: '0.85rem' }}>Оценки</Link>
                    <Link to={`/dashboard/parent/schedule?child=${child.name}`} className="btn btn-ghost" style={{ flex: 1, fontSize: '0.85rem' }}>Расписание</Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Счета к оплате</h3>
            <Link to="/dashboard/parent/payments" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все</Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['Счёт', 'Ребёнок', 'Тип', 'Сумма', 'Срок', 'Статус', 'Действие'].map((h, i) => (
                    <th key={i} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Счёты не найдены</td></tr>
                ) : (
                  invoices.map((inv, i) => (
                    <tr key={inv.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{inv.id || 'INV-' + i}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{inv.student_name || '—'}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{inv.type || '—'}</td>
                      <td style={{ padding: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{inv.amount} ₽</td>
                      <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{inv.due_date || '—'}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600,
                          backgroundColor: inv.status === 'paid' ? 'var(--success-light)' : 'var(--error-light)',
                          color: inv.status === 'paid' ? 'var(--success)' : 'var(--error)',
                        }}>
                          {inv.status === 'paid' ? 'Оплачен' : 'К оплате'}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        {inv.status === 'pending' && (
                          <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                            Оплатить (СБП)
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

        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Последние оценки детей</h3>
            <Link to="/dashboard/parent/grades" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все</Link>
          </div>
          <div style={{ padding: '0 20px 20px' }}>
            {recentGrades.length > 0 ? (
              recentGrades.map((g, i) => (
                <div key={g.id || i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: i < recentGrades.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '0.85rem' }}>
                      {g.student_name ? g.student_name[0] : '—'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{g.student_name || '—'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{g.subject} • {g.created_at ? new Date(g.created_at).toLocaleDateString('ru-RU') : '—'}</div>
                    </div>
                  </div>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: '32px', height: '32px', borderRadius: '50%',
                    backgroundColor: g.value >= 4 ? 'var(--success-light)' : g.value === 3 ? 'var(--accent-light)' : 'var(--error-light)',
                    color: g.value >= 4 ? 'var(--success)' : g.value === 3 ? 'var(--accent)' : 'var(--error)',
                    fontWeight: 700
                  }}>
                    {g.value}
                  </span>
                </div>
              ))
            ) : (
              <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>Оценок не найдено</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
