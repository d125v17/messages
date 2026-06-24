# Architecture Overview

This repository contains a full-stack messaging application with a separate backend and frontend.

- `back-end/` — NestJS API server with database, authentication, and real-time message delivery.
- `front-end/` — Next.js application that provides login/sign-up flows and a protected messages page.

## Backend Architecture

### Core technologies
- NestJS 10
- TypeORM
- PostgreSQL
- JWT authentication with Passport
- Socket.IO for WebSocket-based real-time updates
- bcrypt for password hashing
- class-validator / class-transformer for DTO validation
- Docker Compose for PostgreSQL service

### Module structure

- `src/app.module.ts` — root module importing all feature modules.
- `src/main.ts` — NestJS bootstrap entry point.
- `src/database/database.module.ts` — TypeORM configuration using environment variables.
- `back-end/docker-compose.yml` — PostgreSQL container definition.

### Feature modules

#### Auth
- `src/auth/auth.module.ts`
- `src/auth/auth.service.ts`
- `src/auth/controllers/auth.controller.ts`
- `src/auth/strategies/jwt.strategy.ts`
- `src/auth/guards/jwt-auth.guard.ts`

Responsibilities:
- user registration and login
- JWT creation and validation
- protecting API endpoints

#### Users
- `src/users/users.module.ts`
- `src/users/users.service.ts`
- `src/users/users.repository.ts`
- `src/users/entities/user.entity.ts`

Responsibilities:
- user persistence
- password hashing and validation
- user lookup by email or ID

#### Topics
- `src/topics/topics.module.ts`
- `src/topics/topics.service.ts`
- `src/topics/topics.repository.ts`
- `src/topics/topics.controller.ts`
- `src/topics/entities/topic.entity.ts`

Responsibilities:
- topic management
- public topic listing

#### Messages
- `src/messages/messages.module.ts`
- `src/messages/messages.service.ts`
- `src/messages/messages.repository.ts`
- `src/messages/messages.controller.ts`
- `src/messages/gateways/messages.gateway.ts`
- `src/messages/entities/message.entity.ts`

Responsibilities:
- CRUD operations for messages with topic and user relations
- message length validation and filtering
- broadcast updates via WebSocket events

### Real-time flow
1. Client connects to the backend websocket gateway.
2. Authenticated clients join topic-related rooms.
3. When messages are created, updated, or deleted, the server broadcasts events to connected clients.
4. Frontend listeners update the UI in real time.

## Frontend Architecture

### Core technologies
- Next.js 14 (App Router)
- React 18
- TypeScript
- axios for REST calls
- socket.io-client for WebSocket connectivity
- localStorage for auth persistence

### App structure

- `app/layout.tsx` — root layout and `AuthProvider` wrapper.
- `app/globals.css` — shared styles for UI components.
- `app/page.tsx` — landing or overview page.
- `app/login/page.tsx` — login page.
- `app/sign-up/page.tsx` — signup page.
- `app/messages/page.tsx` — protected messages page.

### Shared client modules
- `lib/api/client.ts` — axios client with JWT interceptor.
- `context/AuthContext.tsx` — auth state, login/sign-up/logout methods, token persistence.
- `hooks/useMessagesWebSocket.ts` — socket connection, auth token attachment, event hooks.

### UI components
- `components/MessageForm.tsx` — new message form with validation.
- `components/MessagesTable.tsx` — message list display with actions.
- `components/EditMessageModal.tsx` — message edit modal.
- `components/DeleteMessageConfirm.tsx` — delete confirmation prompt.
- `components/ProtectedRoute.tsx` — page guard for authenticated routes.

### Data and auth flow
- Users log in or sign up with email/password.
- The backend returns a JWT token and user information.
- Token is stored in `localStorage` and attached to axios requests.
- Protected frontend pages verify auth state before showing content.
- Messages page fetches topics and messages, then listens for real-time updates.

## Environment and runtime

### Backend environment
Configured via `back-end/.env.example`:
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `PORT`
- `JWT_SECRET`, `JWT_EXPIRATION`
- `WS_PORT`

### Frontend environment
- Uses `NEXT_PUBLIC_API_BASE_URL` for backend API requests if defined.

## Summary

This app separates concerns clearly:
- backend handles auth, persistence, business logic, and live events
- frontend handles auth UI, token storage, content rendering, and websocket subscriptions

The architecture supports real-time messaging using Socket.IO and a clean, modular NestJS backend with a modern Next.js frontend.