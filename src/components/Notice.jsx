// The message after every action, like the print() lines of the Python version.
export default function Notice({ notice, onClose }) {
  return (
    <div className="notice-slot" aria-live="polite">
      {notice && (
        <div key={notice.id} className={`notice ${notice.tone}`} role={notice.tone === 'bad' ? 'alert' : 'status'}>
          <span>{notice.text}</span>
          <button type="button" className="btn ghost small" onClick={onClose} aria-label="Close message">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
