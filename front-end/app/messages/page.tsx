'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../lib/api/client';
import ProtectedRoute from '../../components/ProtectedRoute';
import { useAuth } from '../../context/AuthContext';
import MessagesTable from '../../components/MessagesTable';
import MessageForm from '../../components/MessageForm';
import EditMessageModal from '../../components/EditMessageModal';
import DeleteMessageConfirm from '../../components/DeleteMessageConfirm';
import useMessagesWebSocket from '../../hooks/useMessagesWebSocket';

type Topic = {
  id: string;
  name: string;
};

type Message = {
  id: string;
  text: string;
  createdAt: string;
  user: { id: string; email: string };
  topic: Topic;
};

const LIMIT_OPTIONS = [5, 10, 20];
const DEFAULT_LIMIT = 5;

export default function MessagesPage() {
  const { user, token, logout } = useAuth();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [sort, setSort] = useState<'createdAt' | 'text'>('createdAt');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [newMessageText, setNewMessageText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [editError, setEditError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [deletingMessage, setDeletingMessage] = useState<Message | null>(null);

  const topicOptions = useMemo(
    () => topics.map((topic) => ({ value: topic.id, label: topic.name })),
    [topics],
  );

  useEffect(() => {
    const loadTopics = async () => {
      try {
        const response = await api.get('/topics');
        const topicData: Topic[] = response.data.data || response.data;
        setTopics(topicData);
        if (topicData.length > 0) {
          setSelectedTopic((prev) => prev || topicData[0].id);
        }
      } catch (err) {
        setError('Unable to load topics.');
      }
    };

    loadTopics();
  }, []);

  const fetchMessages = useCallback(async (pageToLoad = 1) => {
    if (!selectedTopic) return;
    try {
      setLoading(true);
      setError('');

      const query = new URLSearchParams();
      query.set('topicId', selectedTopic);
      query.set('sort', sort);
      query.set('page', String(pageToLoad));
      query.set('limit', String(limit));
      if (dateFrom) query.set('dateFrom', dateFrom);
      if (dateTo) query.set('dateTo', dateTo);

      const response = await api.get(`/messages?${query.toString()}`);
      const body = response.data;
      const loadedMessages: Message[] = body.data || body;
      setMessages(loadedMessages);
      setPage(body.page || pageToLoad);
      setPages(body.pages || 1);
      setTotal(body.total ?? loadedMessages.length);
    } catch (err) {
      setError('Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, [selectedTopic, sort, dateFrom, dateTo, limit]);

  useEffect(() => {
    setPage(1);
  }, [selectedTopic, sort, dateFrom, dateTo, limit]);

  useEffect(() => {
    if (selectedTopic) {
      fetchMessages(page);
    }
  }, [selectedTopic, sort, dateFrom, dateTo, limit, page, fetchMessages]);

  const goToPage = (target: number) => {
    if (target < 1 || target > pages || target === page || loading) return;
    setPage(target);
  };

  const pageNumbers = useMemo(() => {
    const windowSize = 5;
    let start = Math.max(1, page - Math.floor(windowSize / 2));
    let end = Math.min(pages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    const result: number[] = [];
    for (let i = start; i <= end; i += 1) {
      result.push(i);
    }
    return result;
  }, [page, pages]);

  useMessagesWebSocket({
    token,
    topicId: selectedTopic,
    onMessageCreated: () => {
      fetchMessages(page);
    },
    onMessageUpdated: () => {
      fetchMessages(page);
    },
    onMessageDeleted: () => {
      fetchMessages(page);
    },
    onError: (msg) => setError(msg),
  });

  const handleSendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newMessageText.trim() || !token) {
      return;
    }
    setFormError('');
    if (newMessageText.length > 240) {
      setFormError('Message must be 240 characters or less.');
      return;
    }

    try {
      await api.post('/messages', {
        topicId: selectedTopic,
        text: newMessageText,
      });
      setNewMessageText('');
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Unable to send message.');
    }
  };

  const handleEditMessage = (message: Message) => {
    setEditingMessage(message);
    setEditError('');
  };

  const handleSaveEdit = async (text: string) => {
    if (!editingMessage) return;
    setSubmittingEdit(true);
    setEditError('');

    try {
      const response = await api.patch(`/messages/${editingMessage.id}`, { text });
      setMessages((prev) => prev.map((item) => (item.id === editingMessage.id ? response.data : item)));
      setEditingMessage(null);
    } catch (err: any) {
      setEditError(err?.response?.data?.message || 'Unable to update message.');
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDeleteMessage = (message: Message) => {
    setDeletingMessage(message);
    setDeleteError('');
  };

  const confirmDelete = async () => {
    if (!deletingMessage) return;
    setDeleting(true);
    setDeleteError('');

    try {
      await api.delete(`/messages/${deletingMessage.id}`);
      setMessages((prev) => prev.filter((item) => item.id !== deletingMessage.id));
      setDeletingMessage(null);
    } catch (err: any) {
      setDeleteError(err?.response?.data?.message || 'Unable to delete message.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ProtectedRoute>
      <main className="container">
        <div className="header">
          <div>
            <h1>Messages</h1>
            <p>Filter by topic, date range, and sort the feed.</p>
          </div>
          <button className="button secondary" onClick={logout}>Logout</button>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <label>
            Topic
            <select
              className="select"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
            >
              {topicOptions.map((topic) => (
                <option key={topic.value} value={topic.value}>
                  {topic.label}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <label>
              Date from
              <input
                className="input"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </label>
            <label>
              Date to
              <input
                className="input"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="pagination-bar">
          <label className="pagination-limit">
            Per page
            <select
              className="select"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              {LIMIT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <span className="pagination-info">
            {total > 0
              ? `Showing ${(page - 1) * limit + 1}-${Math.min(page * limit, total)} of ${total}`
              : 'No messages'}
          </span>
        </div>

        <div>
          <MessagesTable
            messages={messages}
            currentUserId={user?.id || null}
            loading={loading}
            sort={sort}
            onSortChange={(newSort) => setSort(newSort)}
            onEdit={handleEditMessage}
            onDelete={handleDeleteMessage}
          />
        </div>

        {pages > 1 && (
          <nav className="pagination" aria-label="Messages pagination">
            <button
              type="button"
              className="button secondary"
              onClick={() => goToPage(1)}
              disabled={page <= 1 || loading}
            >
              « First
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1 || loading}
            >
              ‹ Prev
            </button>

            {pageNumbers.map((number) => (
              <button
                key={number}
                type="button"
                className={`button pagination-page${number === page ? '' : ' secondary'}`}
                onClick={() => goToPage(number)}
                disabled={loading}
                aria-current={number === page ? 'page' : undefined}
              >
                {number}
              </button>
            ))}

            <button
              type="button"
              className="button secondary"
              onClick={() => goToPage(page + 1)}
              disabled={page >= pages || loading}
            >
              Next ›
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => goToPage(pages)}
              disabled={page >= pages || loading}
            >
              Last »
            </button>

            <span className="pagination-status">Page {page} of {pages}</span>
          </nav>
        )}

        <MessageForm
          topics={topics}
          selectedTopic={selectedTopic}
          messageText={newMessageText}
          onTopicChange={(value) => setSelectedTopic(value)}
          onMessageChange={(value) => setNewMessageText(value)}
          onSubmit={handleSendMessage}
          submitting={false}
          error={formError}
        />

        <EditMessageModal
          open={Boolean(editingMessage)}
          message={editingMessage ? { id: editingMessage.id, text: editingMessage.text } : null}
          onSave={handleSaveEdit}
          onCancel={() => setEditingMessage(null)}
          saving={submittingEdit}
          error={editError}
        />

        <DeleteMessageConfirm
          open={Boolean(deletingMessage)}
          message={deletingMessage ? { id: deletingMessage.id, text: deletingMessage.text } : null}
          onConfirm={confirmDelete}
          onCancel={() => setDeletingMessage(null)}
          deleting={deleting}
        />

        {deleteError && <div className="error">{deleteError}</div>}
      </main>
    </ProtectedRoute>
  );
}
