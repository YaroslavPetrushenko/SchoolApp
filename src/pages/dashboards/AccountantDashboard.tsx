import { Link } from 'react-router-dom';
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

export function AccountantDashboard() {
  const [stats, setStats] = useState<{ title: string; value: string | number; change?: string; icon: React.ReactNode }[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [debtors, setDebtors] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [paymentsRes, statsRes] = await Promise.all([
          getJSON('/payments?limit=100'),
          getJSON('/payments/stats'),
        ]);

        const payments = paymentsRes.payments || [];
        const statsData = statsRes.stats || {};

        setInvoices(payments);
        setDebtors(payments.filter((p: any) => p.status === 'overdue'));
        setPayments(payments.filter((p: any) => p.status === 'paid'));

        setStats([
          { title: 'Выручка за месяц', value: statsData.total_amount || 0, change: '+12% к прошлому', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> },
          { title: 'Оплачено', value: statsData.paid_amount || 0, change: statsData.total > 0 ? Math.round((statsData.paid / statsData.total) * 100) + '%' : '0%', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><polyline points="20 6 9 17 4 12"/></svg> },
          { title: 'К оплате', value: statsData.pending_amount || 0, change: statsData.total > 0 ? Math.round((statsData.pending / statsData.total) * 100) + '%' : '0%', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> },
          { title: 'Должников', value: statsData.overdue || 0, change: '', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
        ]);
      } catch (err: any) {
        setError(err.message || 'Не удалось загрузить данные');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Панель бухгалтера</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Выставление счетов и контроль оплат</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link to="/dashboard/accountant/invoices/new" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Создать счёт
            </Link>
            <Link to="/dashboard/accountant/invoices/auto" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
              Автовыставление
            </Link>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          {stats.map((stat, i) => <StatCard key={i} {...stat} />)}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <section style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Последние счета</h3>
            <Link to="/dashboard/accountant/invoices" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все</Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['Счёт', 'Ученик', 'Класс', 'Тип', 'Сумма', 'Срок', 'Статус'].map((h, i) => (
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
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{inv.class_name || '—'}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{inv.type || '—'}</td>
                      <td style={{ padding: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{inv.amount} ₽</td>
                      <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{inv.due_date || '—'}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600,
                          backgroundColor: inv.status === 'paid' ? 'var(--success-light)' : inv.status === 'overdue' ? 'var(--error-light)' : 'var(--accent-light)',
                          color: inv.status === 'paid' ? 'var(--success)' : inv.status === 'overdue' ? 'var(--error)' : 'var(--accent)',
                        }}>
                          {inv.status === 'paid' ? 'Оплачен' : inv.status === 'overdue' ? 'Просрочен' : 'К оплате'}
                        </span>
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
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Должники (просрочено)</h3>
            <Link to="/dashboard/accountant/debtors" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все {debtors.length}</Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['Ученик', 'Класс', 'Родитель', 'Телефон', 'Сумма', 'Просрочка', 'Действие'].map((h, i) => (
                    <th key={i} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {debtors.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Должников не найдено</td></tr>
                ) : (
                  debtors.map((d, i) => (
                    <tr key={d.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{d.student_name || '—'}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{d.class_name || '—'}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{d.parent_name || '—'}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{d.phone || '—'}</td>
                      <td style={{ padding: '12px', fontWeight: 500, color: 'var(--error)' }}>{d.amount} ₽</td>
                      <td style={{ padding: '12px', color: 'var(--error)', fontWeight: 500 }}>{d.overdue_days || 0} дн.</td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <a href={`tel:${(d.phone || '').replace(/\\s|\\(|\\)|-/g, '')}`} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>Позвонить</a>
                          <button className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '0.75rem', color: 'var(--accent)' }}>Напомнить</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>Последние оплаты</h2>
          <Link to="/dashboard/accountant/payments" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все</Link>
        </div>
        <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['ID', 'Ученик', 'Сумма', 'Способ', 'Дата', 'Статус'].map((h, i) => (
                    <th key={i} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Оплат не найдено</td></tr>
                ) : (
                  payments.map((p, i) => (
                    <tr key={p.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{p.id || 'PAY-' + i}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{p.student_name || '—'}</td>
                      <td style={{ padding: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{p.amount} ₽</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '4px 8px', backgroundColor: p.method === 'СБП' ? 'var(--accent-light)' : 'var(--bg-tertiary)', color: p.method === 'СБП' ? 'var(--accent)' : 'var(--text-secondary)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600
                        }}>
                          {p.method}
                        </span>
                      </td>
                      <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{p.created_at ? new Date(p.created_at).toLocaleString('ru-RU') : '—'}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600,
                          backgroundColor: p.status === 'success' ? 'var(--success-light)' : 'var(--error-light)',
                          color: p.status === 'success' ? 'var(--success)' : 'var(--error)',
                        }}>
                          {p.status === 'success' ? 'Успешно' : 'Ошибка'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
