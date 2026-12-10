import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useState, useEffect, useRef } from 'react';
import { getJSON, postJSON } from '../../utils/api';
import '../../styles/globals.css';
import '../../styles/components.css';

interface Message {
  id: string | number;
  author: string;
  authorRole: string;
  text: string;
  time: string;
  avatar: string;
  file?: string;
}

interface ChatPageProps {
  chatId: string;
}

export function ChatPage({ chatId }: ChatPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [chatTitle, setChatTitle] = useState('Чат');
  const [chatSubtitle, setChatSubtitle] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load messages for this chat
    getJSON(`/chats/${chatId}/messages`)
      .then((data: any) => {
        const list = data.messages || [];
        setMessages(list.map((m: any) => ({
          id: m.id,
          author: m.sender_name || 'Пользователь',
          authorRole: m.sender_role || 'student',
          text: m.text || '',
          time: m.created_at ? new Date(m.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '—',
          avatar: m.sender_name ? m.sender_name.split(' ').map((n: string) => n[0]).join('') : '??',
          file: m.file_url || undefined,
        })));
      })
      .catch(() => setMessages([]));
  }, [chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() && !fileName) return;

    try {
      const msg = await postJSON(`/chats/${chatId}/messages`, {
        text: newMessage,
        file_url: fileName || null,
      });
      setMessages(prev => [...prev, {
        id: msg.message?.id || Date.now(),
        author: user?.name || 'Пользователь',
        authorRole: user?.role || 'student',
        text: newMessage,
        time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
        avatar: user ? (user as any).full_name?.split(' ').map((n: string) => n[0]).join('') || '??' : '??',
        file: fileName ?? undefined,
      }]);
      setNewMessage('');
      setFileName(null);
    } catch (err: any) {
      alert(err.message || 'Не удалось отправить сообщение');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setFileName(file.name);
  };

  const handleBack = () => navigate('/dashboard');

  const chatTypes: Record<string, { title: string; subtitle: string; backLabel: string }> = {
    'class-9A': { title: 'Чат класса 9А', subtitle: 'Классный руководитель • 26 учеников', backLabel: 'Классы' },
    'teacher-parent': { title: 'Чат с родителем', subtitle: 'Родитель • ученик 9А', backLabel: 'Ученики' },
    'teacher-student': { title: 'Чат с учеником', subtitle: 'Ученик • класс 9А', backLabel: 'Ученики' },
  };

  const chat = chatTypes[chatId || 'class-9A'];
  setChatTitle(chat.title);
  setChatSubtitle(chat.subtitle);

  return (
    <div>
      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
          <div>
            <button onClick={handleBack} className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: '0.85rem', color: 'var(--accent)' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              {chat.backLabel}
            </button>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>{chatTitle}</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>{chatSubtitle}</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>Прикрепить файл</button>
            <button className="btn btn-primary" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>Уведомить всех</button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                {['Участник', 'Роль', 'Статус', 'Сообщение', 'Время', 'Действие'].map((h, i) => (
                  <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {messages.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Сообщений не найдено</td></tr>
              ) : (
                messages.map((msg, i) => (
                  <tr key={msg.id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{msg.author}</td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{msg.authorRole}</td>
                    <td style={{ padding: '16px' }}><span style={{ padding: '4px 8px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-sm)', fontSize: '0.7rem', fontWeight: 600 }}>Онлайн</span></td>
                    <td style={{ padding: '16px', color: 'var(--text-primary)', fontSize: '0.85rem', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{msg.text}</td>
                    <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{msg.time}</td>
                    <td style={{ padding: '16px' }}>
                      <button className="btn btn-ghost" style={{ padding: '6px 8px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ответить</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)', padding: '20px', borderRadius: '0 0 var(--radius-md) var(--radius-md)', position: 'sticky', bottom: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', fontSize: '0.7rem', fontWeight: 600, flexShrink: 0 }}>
            <input type="file" style={{ display: 'none' }} onChange={handleFileChange} />
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="Напишите сообщение..."
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSend(e)}
            style={{ flex: 1 }}
            disabled={!user}
          />
          <button onClick={handleSend} className="btn btn-primary" disabled={!newMessage.trim() && !fileName} style={{ padding: '10px 20px', fontSize: '0.85rem' }}>
            Отправить
          </button>
          {fileName && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)', padding: '4px 10px', borderRadius: 'var(--radius-sm)', whiteSpace: 'nowrap' }}>
              📎 {fileName}
            </span>
          )}
        </div>
        <div ref={messagesEndRef} />
      </section>
    </div>
  );
}
