'use client';

import { useEffect, useState } from 'react';

type Message = {
  id: string;
  text: string;
};

type Props = {
  open: boolean;
  message: Message | null;
  onSave: (text: string) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
  error?: string;
};

export default function EditMessageModal({ open, message, onSave, onCancel, saving, error }: Props) {
  const [text, setText] = useState('');

  useEffect(() => {
    if (message) {
      setText(message.text);
    }
  }, [message]);

  if (!open || !message) {
    return null;
  }

  const remaining = 240 - text.length;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 50,
      padding: '1rem',
    }}>
      <div style={{ background: '#fff', borderRadius: '1rem', width: '100%', maxWidth: '520px', padding: '1.5rem' }}>
        <h2>Edit message</h2>
        <textarea
          className="textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={240}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <span>{remaining} characters remaining</span>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="button" className="button secondary" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button
              type="button"
              className="button"
              disabled={saving || text.trim().length === 0 || text.length > 240}
              onClick={() => onSave(text)}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
      </div>
    </div>
  );
}
