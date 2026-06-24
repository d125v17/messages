'use client';

type Message = {
  id: string;
  text: string;
};

type Props = {
  open: boolean;
  message: Message | null;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  deleting: boolean;
};

export default function DeleteMessageConfirm({ open, message, onConfirm, onCancel, deleting }: Props) {
  if (!open || !message) {
    return null;
  }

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
        <h2>Delete message</h2>
        <p>Are you sure you want to delete this message?</p>
        <p style={{ fontStyle: 'italic', margin: '1rem 0' }}>
          {message.text}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="button secondary" onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="button" onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
