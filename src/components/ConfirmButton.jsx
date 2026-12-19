import { useEffect, useRef, useState } from 'react';

// A button that asks once before doing something that can't be undone.
// First click: "Cancel booking?" with Yes and Keep. Second click on Yes: does it.
export default function ConfirmButton({ label, question, yesLabel = 'Yes', noLabel = 'Keep', onConfirm, className = 'btn danger small' }) {
  const [asking, setAsking] = useState(false);
  const yesRef = useRef(null);

  useEffect(() => {
    if (asking) yesRef.current?.focus();
  }, [asking]);

  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <span className="confirm" role="group" aria-label={question}>
      <span className="confirm-q">{question}</span>
      <button
        ref={yesRef}
        type="button"
        className="btn danger small"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {yesLabel}
      </button>
      <button type="button" className="btn ghost small" onClick={() => setAsking(false)}>
        {noLabel}
      </button>
    </span>
  );
}
