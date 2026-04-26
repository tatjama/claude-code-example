import { useState, useEffect } from 'react';
import { DocumentUpload } from './components/DocumentUpload';
import { DocumentList } from './components/DocumentList';
import { Chat } from './components/Chat';
import { api } from './api/client';

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [sidebarTab, setSidebarTab] = useState('docs');

  useEffect(() => {
    api.documents.list().then(setDocuments).catch(console.error);
    api.chat.listSessions().then(setSessions).catch(console.error);
  }, []);

  async function createSession() {
    try {
      const session = await api.chat.createSession('New chat');
      setSessions((prev) => [session, ...prev]);
      setActiveSession(session.id);
      setSidebarTab('chats');
    } catch (e) {
      alert(e.message);
    }
  }

  async function deleteSession(id) {
    try {
      await api.chat.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSession === id) setActiveSession(null);
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <div style={styles.app}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h1 style={styles.logo}>📚 DocChat</h1>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          <button
            style={{ ...styles.tab, ...(sidebarTab === 'docs' ? styles.tabActive : {}) }}
            onClick={() => setSidebarTab('docs')}
          >
            Documents
          </button>
          <button
            style={{ ...styles.tab, ...(sidebarTab === 'chats' ? styles.tabActive : {}) }}
            onClick={() => setSidebarTab('chats')}
          >
            Chats
          </button>
        </div>

        {sidebarTab === 'docs' && (
          <>
            <DocumentUpload
              onUploaded={(doc) => setDocuments((prev) => [doc, ...prev])}
            />
            <DocumentList
              documents={documents}
              onDeleted={(id) => setDocuments((prev) => prev.filter((d) => d.id !== id))}
            />
          </>
        )}

        {sidebarTab === 'chats' && (
          <div style={styles.sessionPanel}>
            <button style={styles.newChatBtn} onClick={createSession}>
              + New chat
            </button>
            <ul style={styles.sessionList}>
              {sessions.map((s) => (
                <li
                  key={s.id}
                  style={{ ...styles.sessionItem, ...(activeSession === s.id ? styles.sessionItemActive : {}) }}
                  onClick={() => setActiveSession(s.id)}
                >
                  <span style={styles.sessionTitle}>💬 {s.title}</span>
                  <button
                    style={styles.deleteSessionBtn}
                    onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                    title="Delete session"
                  >
                    ✕
                  </button>
                </li>
              ))}
              {sessions.length === 0 && (
                <p style={styles.emptySessions}>No sessions yet.</p>
              )}
            </ul>
          </div>
        )}
      </aside>

      {/* Main */}
      <main style={styles.main}>
        <Chat sessionId={activeSession} />
      </main>
    </div>
  );
}

const styles = {
  app: { display: 'flex', height: '100vh', overflow: 'hidden' },
  sidebar: {
    width: 280,
    flexShrink: 0,
    background: '#f9fafb',
    borderRight: '1px solid #e5e7eb',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
  },
  sidebarHeader: { padding: '16px', borderBottom: '1px solid #e5e7eb' },
  logo: { fontSize: 18, fontWeight: 700, color: '#111827' },
  tabs: { display: 'flex', borderBottom: '1px solid #e5e7eb' },
  tab: {
    flex: 1,
    padding: '10px',
    background: 'none',
    border: 'none',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    color: '#6b7280',
  },
  tabActive: { color: '#4f46e5', borderBottom: '2px solid #4f46e5' },
  sessionPanel: { padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 },
  newChatBtn: {
    padding: '8px 12px',
    background: '#4f46e5',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 500,
  },
  sessionList: { listStyle: 'none' },
  sessionItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 10px',
    borderRadius: 6,
    cursor: 'pointer',
    marginBottom: 4,
  },
  sessionItemActive: { background: '#eef2ff' },
  sessionTitle: { fontSize: 13, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  deleteSessionBtn: {
    background: 'none',
    border: 'none',
    color: '#9ca3af',
    cursor: 'pointer',
    fontSize: 12,
    padding: '2px 4px',
    flexShrink: 0,
  },
  emptySessions: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginTop: 12 },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
};
