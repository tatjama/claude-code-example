import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { api } from '../api/client';

export function Chat({ sessionId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef();

  useEffect(() => {
    if (!sessionId) return;
    api.chat.getMessages(sessionId).then(setMessages).catch(console.error);
  }, [sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function send(e) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    setInput('');
    setError(null);
    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setLoading(true);

    try {
      const { answer, sources } = await api.chat.sendMessage(sessionId, question);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: answer, sources },
      ]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (!sessionId) {
    return (
      <div style={styles.placeholder}>
        <p>Select a chat session or create a new one to start.</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.messages}>
        {messages.map((msg, i) => (
          <div key={i} style={{ ...styles.message, ...(msg.role === 'user' ? styles.userMsg : styles.assistantMsg) }}>
            <div style={styles.bubble}>
              {msg.role === 'assistant' ? (
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              ) : (
                <p>{msg.content}</p>
              )}
              {msg.sources && msg.sources.length > 0 && (
                <div style={styles.sources}>
                  {msg.sources.map((s, j) => (
                    <span key={j} style={styles.sourceTag}>
                      📄 {s.document} ({s.similarity}%)
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ ...styles.message, ...styles.assistantMsg }}>
            <div style={styles.bubble}>
              <span style={styles.typing}>●●●</span>
            </div>
          </div>
        )}
        {error && <p style={styles.error}>{error}</p>}
        <div ref={bottomRef} />
      </div>

      <form style={styles.form} onSubmit={send}>
        <input
          style={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about your documents..."
          disabled={loading}
        />
        <button style={styles.sendBtn} type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: { display: 'flex', flexDirection: 'column', height: '100%' },
  placeholder: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#9ca3af',
    fontSize: 14,
  },
  messages: { flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 },
  message: { display: 'flex' },
  userMsg: { justifyContent: 'flex-end' },
  assistantMsg: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '75%',
    padding: '10px 14px',
    borderRadius: 12,
    fontSize: 14,
    lineHeight: 1.6,
    background: '#fff',
    border: '1px solid #e5e7eb',
  },
  sources: { marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4 },
  sourceTag: {
    fontSize: 11,
    background: '#eef2ff',
    color: '#4f46e5',
    padding: '2px 8px',
    borderRadius: 12,
    border: '1px solid #c7d2fe',
  },
  typing: { color: '#9ca3af', letterSpacing: 3, fontSize: 18 },
  error: { color: '#dc2626', fontSize: 13, textAlign: 'center' },
  form: { display: 'flex', gap: 8, padding: '12px 16px', borderTop: '1px solid #e5e7eb', background: '#fff' },
  input: {
    flex: 1,
    padding: '8px 12px',
    border: '1px solid #d1d5db',
    borderRadius: 8,
    fontSize: 14,
    outline: 'none',
  },
  sendBtn: {
    padding: '8px 16px',
    background: '#4f46e5',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 14,
    cursor: 'pointer',
    fontWeight: 500,
  },
};
