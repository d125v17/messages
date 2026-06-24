'use client';

type Topic = {
  id: string;
  name: string;
};

type Message = {
  id: string;
  text: string;
  createdAt: string;
  user: {
    id: string;
    email: string;
  };
  topic: Topic;
};

type Props = {
  messages: Message[];
  currentUserId: string | null;
  loading: boolean;
  sort: 'createdAt' | 'text';
  onSortChange: (sort: 'createdAt' | 'text') => void;
  onEdit: (message: Message) => void;
  onDelete: (message: Message) => void;
};

const sortLabel = (sort: 'createdAt' | 'text') => {
  if (sort === 'createdAt') return 'Date';
  return 'Text';
};

export default function MessagesTable({
  messages,
  currentUserId,
  loading,
  sort,
  onSortChange,
  onEdit,
  onDelete,
}: Props) {
  return (
    <div className="card">
      <div className="header" style={{ gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2>Messages</h2>
          <p>{messages.length} messages loaded</p>
        </div>
        <div>
          <span style={{ marginRight: '0.75rem' }}>Sort by:</span>
          <button
            type="button"
            className="button secondary"
            onClick={() => onSortChange('createdAt')}
            style={{ opacity: sort === 'createdAt' ? 1 : 0.7 }}
          >
            Date
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => onSortChange('text')}
            style={{ opacity: sort === 'text' ? 1 : 0.7, marginLeft: '0.5rem' }}
          >
            Text
          </button>
        </div>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>User</th>
            <th>Topic</th>
            <th>Message</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5}>Loading messages…</td>
            </tr>
          ) : messages.length === 0 ? (
            <tr>
              <td colSpan={5}>No messages match the current filters.</td>
            </tr>
          ) : (
            messages.map((message) => (
              <tr key={message.id}>
                <td>{message.user?.email || 'Unknown'}</td>
                <td>{message.topic?.name || 'Unknown'}</td>
                <td>{message.text}</td>
                <td>{new Date(message.createdAt).toLocaleString()}</td>
                <td>
                  {message.user.id === currentUserId ? (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="button" className="button secondary" onClick={() => onEdit(message)}>
                        Edit
                      </button>
                      <button type="button" className="button secondary" onClick={() => onDelete(message)}>
                        Delete
                      </button>
                    </div>
                  ) : (
                    <span className="badge">Read only</span>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
