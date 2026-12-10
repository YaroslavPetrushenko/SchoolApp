import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface Invoice {
  id: string | number;
  childName: string;
  childClass: string;
  type: string;
  amount: number;
  dueDate: string;
  status: 'pending' | 'paid' | 'overdue';
  paymentDate?: string;
  paymentMethod?: string;
}

export function ParentPaymentsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'overdue'>('all');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJSON('/payments')
      .then((data: any) => {
        const list = data.payments || [];
        setInvoices(list.map((inv: any) => ({
          id: inv.id,
          childName: inv.student_name || '—',
          childClass: inv.class_name || '—',
          type: inv.type || '—',
          amount: Number(inv.amount),
          dueDate: inv.due_date ? new Date(inv.due_date).toLocaleDateString('ru-RU') : '—',
          status: inv.status || 'pending',
          paymentDate: inv.paid_at ? new Date(inv.paid_at).toLocaleDateString('ru-RU') : undefined,
          paymentMethod: inv.payment_method || undefined,
        })));
      })
      .catch((err: any) => setError(err.message || 'Не удалось загрузить счета'))
      .finally(() => setLoading(false));
  }, []);

  const filteredInvoices = filter === 'all' ? invoices : invoices.filter(i => i.status === filter);

  const handleBack = () => navigate('/dashboard/parent');

  const statusLabels: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: 'К оплате', color: 'var(--accent)', bg: 'var(--accent-light)' },
    paid: { label: 'Оплачен', color: 'var(--success)', bg: 'var(--success-light)' },
    overdue: { label: 'Просрочен', color: 'var(--error)', bg: 'var(--error-light)' },
  };

  const totalPending = invoices.filter(i => i.status === 'pending').reduce((sum, i) => sum + i.amount, 0);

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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Счета к оплате</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Оплата учёбы и питания через СБП</p>
          </div>
          <button onClick={handleBack} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Назад
          </button>
        </div>

        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
          <div style={{
            padding: '20px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            flex: 1,
            minWidth: '240px',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>К оплате</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--error)' }}>{totalPending.toLocaleString('ru-RU')} ₽</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)', marginBottom: '24px' }}>
          {[
            { key: 'all' as const, label: 'Все' },
            { key: 'pending' as const, label: 'К оплате' },
            { key: 'paid' as const, label: 'Оплачено' },
            { key: 'overdue' as const, label: 'Просрочено' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="btn btn-ghost"
              style={{
                padding: '8px 14px',
                fontSize: '0.85rem',
                color: filter === f.key ? 'var(--accent)' : 'var(--text-secondary)',
                backgroundColor: filter === f.key ? 'var(--accent-light)' : 'transparent',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                whiteSpace: 'nowrap',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Счёт', 'Ребёнок', 'Класс', 'Тип', 'Сумма', 'Срок', 'Статус', 'Действие'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Счёты не найдены</td></tr>
              ) : (
                filteredInvoices.map((inv, i) => (
                  <tr key={inv.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{inv.id}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{inv.childName}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{inv.childClass}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{inv.type}</td>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{inv.amount.toLocaleString('ru-RU')} ₽</td>
                    <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{inv.dueDate}</td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600,
                        backgroundColor: statusLabels[inv.status].bg,
                        color: statusLabels[inv.status].color,
                      }}>
                        {statusLabels[inv.status].label}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      {inv.status === 'pending' && (
                        <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                          Оплатить (СБП)
                        </button>
                      )}
                      {inv.status === 'paid' && (
                        <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>
                          Детали
                        </button>
                      )}
                      {inv.status === 'overdue' && (
                        <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          Оплатить сейчас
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

      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>История оплат</h2>
          <Link to="/dashboard/parent/payments/history" className="btn btn-ghost" style={{ fontSize: '0.8rem' }}>Все операции</Link>
        </div>
        <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                  {['ID', 'Ребёнок', 'Сумма', 'Способ', 'Дата', 'Статус'].map((h, i) => (
                    <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.filter(i => i.status === 'paid').length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Оплат не найдено</td></tr>
                ) : (
                  invoices.filter(i => i.status === 'paid').map((p, i) => (
                    <tr key={p.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{p.id}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{p.childName}</td>
                      <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{p.amount.toLocaleString('ru-RU')} ₽</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{
                          padding: '4px 8px', backgroundColor: p.paymentMethod === 'СБП' ? 'var(--accent-light)' : 'var(--bg-tertiary)',
                          color: p.paymentMethod === 'СБП' ? 'var(--accent)' : 'var(--text-secondary)',
                          borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600,
                        }}>
                          {p.paymentMethod || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{p.paymentDate || '—'}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{ padding: '4px 10px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>Оплачено</span>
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
