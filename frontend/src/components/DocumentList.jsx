import { api } from '../api/client';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentList({ documents, onDeleted }) {
  async function handleDelete(id) {
    if (!confirm('Delete this document?')) return;
    try {
      await api.documents.delete(id);
      onDeleted(id);
    } catch (e) {
      alert(e.message);
    }
  }

  if (documents.length === 0) {
    return <p style={styles.empty}>No documents yet. Upload a PDF to get started.</p>;
  }

  return (
    <ul style={styles.list}>
      {documents.map((doc) => (
        <li key={doc.id} style={styles.item}>
          <div style={styles.info}>
            <span style={styles.name} title={doc.name}>{doc.name}</span>
            <span style={styles.meta}>
              {doc.page_count} p · {formatSize(doc.file_size)} · {doc.chunk_count} chunks
            </span>
          </div>
          <button style={styles.deleteBtn} onClick={() => handleDelete(doc.id)} title="Delete">
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}

const styles = {
  list: { listStyle: 'none', padding: '4px 16px 16px' },
  item: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 10px',
    marginBottom: 6,
    background: '#fff',
    borderRadius: 6,
    border: '1px solid #e5e7eb',
  },
  info: { display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  name: { fontSize: 13, fontWeight: 500, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  meta: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  deleteBtn: {
    flexShrink: 0,
    background: 'none',
    border: 'none',
    color: '#9ca3af',
    cursor: 'pointer',
    fontSize: 14,
    padding: '2px 6px',
    borderRadius: 4,
  },
  empty: { padding: '8px 16px 16px', fontSize: 13, color: '#9ca3af' },
};
