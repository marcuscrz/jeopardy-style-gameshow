import { useRef, useState } from 'react';
import { api, imageSrc } from '../lib/api.js';
import { MAX_IMAGE_MB, ALLOWED_IMAGE_EXTENSIONS } from '../../config.js';

// Image picker with drag-and-drop, preview and remove. Removing does not delete the file on disk.
export default function ImageField({ label, value, onChange }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(file) {
    if (!file) return;
    setError('');
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext)) {
      setError(`Unsupported file type. Use ${ALLOWED_IMAGE_EXTENSIONS.join(', ')}.`);
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setError(`That image is over ${MAX_IMAGE_MB} MB.`);
      return;
    }
    setBusy(true);
    try {
      const { path } = await api.uploadImage(file);
      onChange(path);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="image-field">
      <div className="field-label">{label}</div>
      <div
        className={`dropzone ${dragging ? 'dragging' : ''} ${value ? 'filled' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files?.[0]);
        }}
      >
        {value ? (
          <img className="dropzone-preview" src={imageSrc(value)} alt="" />
        ) : (
          <div className="dropzone-hint">{busy ? 'Uploading…' : 'Drop an image here'}</div>
        )}
        <div className="dropzone-actions">
          <button type="button" className="btn small" disabled={busy} onClick={() => input.current?.click()}>
            {value ? 'Replace…' : 'Choose file…'}
          </button>
          {value && (
            <button type="button" className="btn small danger" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          hidden
          accept={ALLOWED_IMAGE_EXTENSIONS.join(',')}
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}
