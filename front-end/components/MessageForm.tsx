'use client';

import React from 'react';

type Topic = {
  id: string;
  name: string;
};

type Props = {
  topics: Topic[];
  selectedTopic: string;
  messageText: string;
  onTopicChange: (topicId: string) => void;
  onMessageChange: (text: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  submitting: boolean;
  error?: string;
};

export default function MessageForm({
  topics,
  selectedTopic,
  messageText,
  onTopicChange,
  onMessageChange,
  onSubmit,
  submitting,
  error,
}: Props) {
  const remaining = 240 - messageText.length;
  return (
    <div className="card">
      <h2>New message</h2>
      <form onSubmit={onSubmit} className="form">
        <label>
          Topic
          <select
            className="select"
            value={selectedTopic}
            onChange={(e) => onTopicChange(e.target.value)}
            required
          >
            <option value="" disabled>
              Select a topic
            </option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Message
          <textarea
            className="textarea"
            value={messageText}
            onChange={(e) => onMessageChange(e.target.value)}
            maxLength={240}
            rows={4}
            placeholder="Share your thoughts"
            required
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{remaining} characters remaining</span>
          <button type="submit" className="button" disabled={submitting || messageText.trim().length === 0 || messageText.length > 240 || !selectedTopic}>
            {submitting ? 'Sending…' : 'Send message'}
          </button>
        </div>

        {error && <div className="error">{error}</div>}
      </form>
    </div>
  );
}
