'use client';

import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

type Message = {
  id: string;
  text: string;
  createdAt: string;
  user: { id: string; email: string };
  topic: { id: string; name: string };
};

type Options = {
  token: string | null;
  topicId: string;
  onNewMessage?: (message: Message) => void;
  onMessageCreated?: (message: Message) => void;
  onMessageUpdated?: (message: Message) => void;
  onMessageDeleted?: (payload: { id: string }) => void;
  onError?: (message: string) => void;
};

export default function useMessagesWebSocket({ token, topicId, onNewMessage, onMessageCreated, onMessageUpdated, onMessageDeleted, onError }: Options) {
  const socketRef = useRef<Socket | null>(null);
  const createdMessageIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!token || !topicId) {
      return;
    }

    const createdHandler = (message: Message) => {
      if (!message || !message.id) return;
      if (createdMessageIds.current.has(message.id)) return;
      createdMessageIds.current.add(message.id);
      if (createdMessageIds.current.size > 100) {
        const iterator = createdMessageIds.current.values();
        const oldestId = iterator.next().value;
        if (oldestId) {
          createdMessageIds.current.delete(oldestId);
        }
      }

      if (onMessageCreated) {
        onMessageCreated(message);
      } else if (onNewMessage) {
        onNewMessage(message);
      }
    };

    const socket = io(process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000', {
      auth: { token },
      path: '/socket.io',
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('authenticated', () => {
      socket.emit('joinTopic', topicId);
    });

    socket.on('newMessage', createdHandler);
    socket.on('messageCreated', createdHandler);
    socket.on('messageUpdated', (message: Message) => {
      onMessageUpdated?.(message);
    });
    socket.on('messageDeleted', (payload: { id: string }) => {
      onMessageDeleted?.(payload);
    });
    socket.on('connect_error', (error) => {
      onError?.(error?.message || 'WebSocket connection failed.');
    });
    socket.on('unauthorized', () => {
      onError?.('WebSocket unauthorized. Please log in again.');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, topicId, onNewMessage, onMessageCreated, onMessageUpdated, onMessageDeleted, onError]);

  const sendCreateMessage = (payload: { topicId: string; content: string }) => {
    if (!socketRef.current || !socketRef.current.connected) {
      throw new Error('WebSocket is not connected');
    }
    socketRef.current.emit('createMessage', payload);
  };

  return {
    sendCreateMessage,
  };
}
