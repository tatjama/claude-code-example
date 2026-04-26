import { useState, useRef } from 'react';
import { api } from '../api/client';

export function DocumentUpload({ onUploaded }) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef();

  async function handleFile(file) {
    if (!file || file.type !== 'application/pdf') {
      setError('Only PDF files are supported');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const doc = await api.documents.upload(file);
      onUploaded(doc);
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  }

  return (
    <div style={styles.wrapper}>
      <div
        style={{ ...styles.dropzone, ...(dragging ? styles.dropzoneActive : {}) }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />
        {uploading ? (
          <p style={styles.hint}>Uploading and processing...</p>
        ) : (
          <>
            <span style={styles.icon}>📄</span>
            <p style={styles.text}>Drop PDF here or click to upload</p>
            <p style={styles.hint}>Reports and contracts — max 50 MB</p>
          </>
        )}
      </div>
      {error && <p style={styles.error}>{error}</p>}
    </div>
  );
}

const styles = {
  wrapper: { padding: '12px 16px' },
  dropzone: {
    border: '2px dashed #ccc',
    borderRadius: 8,
    padding: 20,
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'border-color 0.2s, background 0.2s',
  },
  dropzoneActive: { borderColor: '#4f46e5', background: '#eef2ff' },
  icon: { fontSize: 28 },
  text: { marginTop: 6, fontSize: 14, color: '#374151' },
  hint: { marginTop: 4, fontSize: 12, color: '#9ca3af' },
  error: { marginTop: 8, fontSize: 13, color: '#dc2626' },
};
