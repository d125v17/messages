# Messages App - Implementation Plan

## Overview
Build a full-stack messaging application with NestJS backend and Next.js frontend. Users authenticate via email/password, manage messages grouped by topics, with real-time updates via WebSocket.

---

## Phase 1: Back-end Foundation & Database Setup

### 1.1 Database & Docker Compose
- **Action**: Create `back-end/docker-compose.yml` with PostgreSQL service
- **Details**: 
  - PostgreSQL v14+, port 5432
  - Database: `messages_db`
  - Credentials in `.env` (DO NOT commit)
  - Volume for persistence: `postgres_data:/var/lib/postgresql/data`
- **Status**: ✅ DONE

### 1.2 Environment & Dependencies
- **Action**: Create `.env.example` template and install database packages
- **Details**:
  - Add `@nestjs/typeorm`, `typeorm`, `pg` (PostgreSQL driver)
  - Add `@nestjs/jwt`, `passport-jwt`, `bcrypt` for auth
  - Add `@nestjs/websockets`, `socket.io` for real-time updates
  - Add `class-validator`, `class-transformer` for DTO validation
  - Devdep: `@nestjs/testing`, `jest`, `@types/jest`
- **Status**: ✅ DONE (.env.example created)

### 1.3 Database Connection Module
- **Action**: Create TypeORM configuration and database module
- **Details**:
  - File: `src/database/database.module.ts`
  - Configure in `app.module.ts` as root import
  - Connection string from `.env`
- **Status**: ✅ DONE

---

## Phase 2: Topics Module

### 2.1 Topics Entity & Migration
- **Action**: Create Topics table with ID and name
- **Details**:
  - Entity: `src/topics/entities/topic.entity.ts`
  - Columns: `id` (PK, UUID), `name` (varchar, unique), `createdAt`, `updatedAt`
  - Migration: Auto-generated via TypeORM CLI
- **Status**: ✅ DONE

### 2.2 Topics Repository & Service
- **Action**: Create repository and business logic for topics
- **Details**:
  - File: `src/topics/topics.repository.ts` (custom repository methods)
  - File: `src/topics/topics.service.ts` (CRUD, getAll)
  - Inject TypeORM repository and custom repository
- **Status**: ✅ DONE

### 2.3 Topics Controller & Endpoint
- **Action**: Create GET /topics endpoint to retrieve all topics with IDs
- **Details**:
  - File: `src/topics/topics.controller.ts`
  - Endpoint: `GET /topics` → returns `[{ id, name }, ...]`
  - No auth required (public endpoint)
- **Status**: ✅ DONE

### 2.4 Seed Topics with 20 Random Words
- **Action**: Create seed script to populate database
- **Details**:
  - File: `src/database/seeds/topics.seed.ts`
  - Run via `npm run seed` script in package.json
  - Insert 20 random word topics (e.g., "technology", "sports", "health", etc.)
- **Status**: ✅ DONE

---

## Phase 3: Users Module & Authentication

### 3.1 Users Entity
- **Action**: Create Users table
- **Details**:
  - Entity: `src/users/entities/user.entity.ts`
  - Columns: `id` (PK, UUID), `email` (varchar, unique), `password` (hashed), `createdAt`, `updatedAt`
  - Password hashed with bcrypt (never store plaintext)
- **Status**: ✅ DONE

### 3.2 Auth Strategy & JWT Configuration
- **Action**: Set up JWT passport strategy
- **Details**:
  - File: `src/auth/strategies/jwt.strategy.ts`
  - File: `src/auth/auth.module.ts`
  - JWT secret from `.env`, expiry: 24 hours
  - Extract Bearer token from Authorization header
- **Status**: ✅ DONE

### 3.3 Auth Guard
- **Action**: Create JWT auth guard for protected endpoints
- **Details**:
  - File: `src/auth/guards/jwt-auth.guard.ts`
  - Guard uses JWT strategy to validate token
  - Attach decoded user payload to request.user
- **Status**: ✅ DONE

### 3.4 Users Repository & Service
- **Action**: Create user CRUD and auth logic
- **Details**:
  - File: `src/users/users.repository.ts`
  - File: `src/users/users.service.ts`
  - Methods: `findByEmail()`, `hashPassword()`, `validatePassword()`
- **Status**: ✅ DONE

### 3.5 Sign-Up Endpoint
- **Action**: Create POST /auth/sign-up
- **Details**:
  - File: `src/auth/controllers/auth.controller.ts`
  - Endpoint: `POST /auth/sign-up` → body: `{ email, password }`
  - Validation: email format, password strength (min 8 chars)
  - Hash password with bcrypt
  - Return: `{ id, email }` (no password or token)
  - Error: 409 if email already exists
- **Status**: ✅ DONE

### 3.6 Login Endpoint
- **Action**: Create POST /auth/login
- **Details**:
  - Endpoint: `POST /auth/login` → body: `{ email, password }`
  - Validate credentials (find user, verify password)
  - Generate JWT token (sub: user.id, email)
  - Return: `{ accessToken, userId, email }`
  - Error: 401 if credentials invalid
- **Status**: ✅ DONE

---

## Phase 4: Messages Module ⭐ UPDATED

### 4.1 Messages Entity ⭐ UPDATED
- **Action**: Create Messages table with NEW constraints
- **Details**:
  - Entity: `src/messages/entities/message.entity.ts`
  - Columns:
    - `id` (UUID, PK)
    - `userId` (FK → users.id)
    - `topicId` (FK → topics.id)
    - `text` (varchar, **max 240 characters**, NOT NULL)
    - `createdAt` (timestamp, auto-set)
    - `updatedAt` (timestamp, auto-set)
  - Relations: ManyToOne User, ManyToOne Topic
  - **NEW**: Add DB constraint to enforce text length ≤ 240 chars
- **Status**: ✅ DONE

### 4.2 Messages Repository & Service ⭐ UPDATED
- **Action**: Create repository with lazy-load, sorting, filtering (including timestamp filter)
- **Details**:
  - File: `src/messages/messages.repository.ts`
  - Methods:
    - `getMessages(page, limit, sort, filters)` → paginated results with user/topic eager-load
    - `createMessage(userId, topicId, text)` → **validate text ≤ 240 chars**
    - `updateMessage(id, userId, text)` → **validate text ≤ 240 chars**
    - `deleteMessage(id, userId)` (only owner or admin)
    - `findById(id)`
  - Sorting fields: `createdAt`, `text`
  - Filter fields: `topicId`, `userId`, **`dateFrom` (timestamp), `dateTo` (timestamp)** (NEW)
  - **NEW Filter Logic**: If `dateFrom` and/or `dateTo` provided, filter messages created within that range
  - Example query: `GET /messages?dateFrom=2026-06-01T00:00:00Z&dateTo=2026-06-24T23:59:59Z`
- **Status**: ✅ DONE

### 4.3 Messages WebSocket Gateway
- **Action**: Create WebSocket gateway for real-time updates
- **Details**:
  - File: `src/messages/gateways/messages.gateway.ts`
  - Events:
    - `messageCreated`, `messageUpdated`, `messageDeleted` → broadcast when any message changes
    - Only emit to authenticated clients
  - Client subscribes to `messageCreated`, `messageUpdated`, `messageDeleted`
  - Payloads:
    - `messageCreated` / `messageUpdated`: full message object
    - `messageDeleted`: `{ id: string }`
- **Status**: ✅ DONE

### 4.4 Messages Controller & Endpoints ⭐ UPDATED
- **Action**: Create protected endpoints for messages CRUD with validation
- **Details**:
  - File: `src/messages/messages.controller.ts`
  - Endpoints (all `@UseGuards(JwtAuthGuard)`):
    - `GET /messages?page=1&limit=10&sort=createdAt&topicId=...&dateFrom=...&dateTo=...` → get messages (paginated, sorted, filtered by topic AND timestamp)
    - `POST /messages` → body: `{ topicId, text }`, **validate text length ≤ 240 chars before save**, returns created message with timestamp, emits WebSocket event
    - `PATCH /messages/:id` → body: `{ text }`, **validate text ≤ 240 chars**, verify ownership, emits WebSocket event
    - `DELETE /messages/:id` → verify ownership, emits WebSocket event
  - Error: 403 if user not owner of message
  - Error: 400 if text exceeds 240 characters (with clear message: "Message must be 240 characters or less")
- **Status**: ✅ DONE

---

## Phase 5: Core Modules & Health

### 5.1 Topics Module Registration
- **Action**: Create `src/topics/topics.module.ts`
- **Details**:
  - Import: TypeOrmModule
  - Export: TopicsService, TopicsController
  - Register: Topic entity, TopicsRepository
- **Status**: ✅ DONE

### 5.2 Users Module Registration
- **Action**: Create `src/users/users.module.ts`
- **Details**:
  - Import: TypeOrmModule
  - Providers: UsersService, UsersRepository
  - Export: UsersService (for auth module)
- **Status**: ✅ DONE

### 5.3 Auth Module Registration
- **Action**: Create `src/auth/auth.module.ts`
- **Details**:
  - Import: PassportModule, JwtModule (with config from env), UsersModule
  - Providers: AuthService, JwtStrategy, JwtAuthGuard, AuthController
  - Export: JwtStrategy, JwtAuthGuard (for use in other modules)
- **Status**: ✅ DONE

### 5.4 Messages Module Registration
- **Action**: Create `src/messages/messages.module.ts`
- **Details**:
  - Import: TypeOrmModule, AuthModule (for guard)
  - Providers: MessagesService, MessagesRepository, MessagesGateway, MessagesController
  - Register: Message entity
- **Status**: ✅ DONE

### 5.5 App Module Integration
- **Action**: Update `src/app.module.ts` to import all modules
- **Details**:
  - Root imports: DatabaseModule, TopicsModule, UsersModule, AuthModule, MessagesModule
- **Status**: ✅ DONE

### 5.6 Health Check Endpoint
- **Action**: Create `GET /health` public endpoint
- **Details**:
  - File: `src/app.controller.ts` (or dedicated health.controller.ts)
  - Returns: `{ status: 'ok', timestamp, uptime }`
  - No authentication required
- **Status**: ✅ DONE

---

## Phase 6: Testing

### 6.1 Unit Tests - Users Module
- **Action**: Write unit tests for users service
- **Details**:
  - File: `src/users/users.service.spec.ts`
  - Test: password hashing, validation, findByEmail
  - Mock: TypeORM repository
- **Status**: ✅ DONE

### 6.2 Unit Tests - Topics Module
- **Action**: Write unit tests for topics service
- **Details**:
  - File: `src/topics/topics.service.spec.ts`
  - Test: getAll, create, delete
  - Mock: TypeORM repository
- **Status**: ✅ DONE

### 6.3 Unit Tests - Messages Module ⭐ UPDATED
- **Action**: Write unit tests for messages service with NEW validation
- **Details**:
  - File: `src/messages/messages.service.spec.ts`
  - Test: create (validate userId/topicId/text length ≤ 240), update (ownership check, text validation), delete (ownership check), getMessages (pagination/filters including timestamp range)
  - Mock: TypeORM repository, WebSocket gateway
  - **NEW**: Test timestamp filtering (dateFrom/dateTo parameters)
  - **NEW**: Test that messages > 240 chars are rejected with 400 error
- **Status**: ✅ DONE

### 6.4 Unit Tests - Auth Module
- **Action**: Write unit tests for auth service
- **Details**:
  - File: `src/auth/auth.service.spec.ts`
  - Test: sign-up (validation, duplicate check), login (credential check, token generation)
  - Mock: UsersService
- **Status**: ✅ DONE

### 6.5 Run Test Suite
- **Action**: Execute all tests with coverage
- **Details**:
  - Command: `npm run test`
  - Target: >80% coverage
- **Status**: ✅ DONE

---

## Phase 7: Front-end Setup (Next.js)

### 7.1 Next.js Project Scaffold
- **Action**: Create Next.js app in `front-end/`
- **Details**:
  - Command: `npx create-next-app@latest front-end --typescript --tailwind` (or manual setup)
  - Structure:
    - `app/layout.tsx` (root layout)
    - `app/page.tsx` (landing/redirect)
    - `app/(auth)/login/page.tsx`
    - `app/(auth)/sign-up/page.tsx`
    - `app/(protected)/messages/page.tsx`
  - Dependencies: `axios`, `socket.io-client`, `js-cookie` (for token storage)
- **Status**: ✅ DONE

### 7.2 API Client Setup
- **Action**: Create reusable API client with axios
- **Details**:
  - File: `lib/api/client.ts`
  - Base URL from `.env.local`: `NEXT_PUBLIC_API_BASE_URL`
  - Interceptor: attach JWT token from localStorage to Authorization header
  - Methods: `get()`, `post()`, `patch()`, `delete()`
- **Status**: ✅ DONE

### 7.3 Authentication Context & Hooks
- **Action**: Create context for user auth state
- **Details**:
  - File: `context/AuthContext.tsx`
  - State: user, token, isAuthenticated
  - Methods: login(), signUp(), logout(), refreshToken()
  - Persist token to localStorage
- **Status**: ✅ DONE

### 7.4 Protected Route Wrapper
- **Action**: Create component to guard protected pages
- **Details**:
  - File: `components/ProtectedRoute.tsx`
  - Redirect to `/login` if not authenticated
  - Show loading state while verifying token
- **Status**: ✅ DONE

### 7.5 Login Page
- **Action**: Build `/login` page with email/password form
- **Details**:
  - File: `app/(auth)/login/page.tsx`
  - Form: email (text), password (password)
  - Validation: required fields, email format
  - Submit: call `authContext.login()`, store token, redirect to `/messages`
  - Link: "Don't have an account? Sign up"
  - Error handling: display API error messages
- **Status**: ✅ DONE

### 7.6 Sign-Up Page
- **Action**: Build `/sign-up` page with email/password form
- **Details**:
  - File: `app/(auth)/sign-up/page.tsx`
  - Form: email, password, confirmPassword
  - Validation: required fields, email format, password match, min 8 chars
  - Submit: call `authContext.signUp()`, auto-login, redirect to `/messages`
  - Link: "Already have an account? Log in"
  - Error handling: duplicate email, weak password
- **Status**: ✅ DONE

### 7.7 Messages Page Layout ⭐ UPDATED
- **Action**: Build `/messages` protected page with table and form
- **Details**:
  - File: `app/(protected)/messages/page.tsx`
  - Layout:
    - Top: Topic dropdown (filter), Sort selector, **Date range picker (dateFrom/dateTo)** (NEW)
    - Center: Messages table (paginated, lazy-load on scroll)
    - Bottom: Message form (textarea max 240 chars + live counter + topic dropdown)
  - Wrap with ProtectedRoute
- **Status**: ✅ DONE

### 7.8 Messages Table Component ⭐ UPDATED
- **Action**: Build table with lazy-load, sorting, filtering by topic AND timestamp
- **Details**:
  - File: `components/MessagesTable.tsx`
  - Columns: User email, Topic, Message text, **Created date/time** (NEW), Actions (Edit, Delete)
  - Lazy-load: fetch next page on scroll near bottom
  - Sorting: click column header to sort (createdAt, text)
  - Filtering: topic dropdown, **date range picker (start/end)** (NEW), apply filter
  - Pagination: page size 10 or 20, show current count
  - Load state: show loading skeleton while fetching
  - Actions visible only for own messages (compare user.id)
  - **NEW**: Display timestamp in ISO format or localized readable format
- **Status**: ✅ DONE

### 7.9 Message Form Component ⭐ UPDATED
- **Action**: Build form to create new messages with character limit validation
- **Details**:
  - File: `components/MessageForm.tsx`
  - Fields: topic dropdown (fetch from `/topics`), textarea (text)
  - **NEW**: Text validation: max 240 characters with live counter (e.g., "120/240 characters")
  - **NEW**: Disable submit button if text exceeds 240 chars
  - Submit: POST to `/messages`, clear form on success
  - Error: show error toast on validation/API failure (including text too long)
  - Success: show success toast, refetch messages table
- **Status**: ✅ DONE

### 7.10 Edit Message Modal ⭐ UPDATED
- **Action**: Build modal to edit own messages with character limit validation
- **Details**:
  - File: `components/EditMessageModal.tsx`
  - Triggered by "Edit" action in table
  - Pre-fill current message text
  - **NEW**: Show character counter (current/240)
  - **NEW**: Disable save button if text exceeds 240 chars
  - Submit: PATCH `/messages/:id`, close modal, refetch table
- **Status**: ✅ DONE

### 7.11 Delete Message Confirmation
- **Action**: Build confirm dialog for message deletion
- **Details**:
  - File: `components/DeleteMessageConfirm.tsx`
  - Triggered by "Delete" action in table
  - Confirm button: DELETE `/messages/:id`, close dialog, refetch table
- **Status**: ✅ DONE

### 7.12 WebSocket Integration
- **Action**: Connect to WebSocket for real-time message updates
- **Details**:
  - File: `hooks/useMessagesWebSocket.ts`
  - Hook: connect on component mount, listen for `messagesUpdated` event
  - Payload handler: refetch messages table on create/update/delete
  - Cleanup: disconnect on unmount
  - Auth: attach JWT token when connecting
- **Status**: ✅ DONE

### 7.13 Messages Page Integration ⭐ UPDATED
- **Action**: Assemble messages page with all components
- **Details**:
  - Update: `app/(protected)/messages/page.tsx`
  - Integrate: MessagesTable, MessageForm, EditMessageModal, DeleteMessageConfirm, useMessagesWebSocket
  - State: handle filters (topic + dateRange), sorting, pagination, loading/error states
  - Initial load: fetch topics (for dropdown), fetch first page of messages with default date range (optional)
  - **NEW**: Wire up date picker to filter messages by timestamp range
- **Status**: ✅ DONE

---

## Phase 8: Verification & Testing ⭐ UPDATED

### 8.1 Backend Build & Run
- **Action**: Verify backend compiles and starts
- **Details**:
  - Commands:
    ```bash
    cd back-end
    npm run build
    npm run start:dev
    ```
  - Expected: server listens on port 3000
  - Check: health endpoint `GET http://localhost:3000/health`
- **Status**: ✅ DONE

### 8.2 Database Connection
- **Action**: Verify PostgreSQL connection and migrations
- **Details**:
  - Start docker-compose: `docker-compose up -d`
  - Run migrations: `npm run typeorm migration:run`
  - Verify tables: topics, users, messages (with text length constraint)
  - Seed data: `npm run seed` (20 topics)
- **Status**: 🔄 TODO

### 8.3 Auth Flow Testing
- **Action**: Test sign-up and login workflows
- **Details**:
  - POST `/auth/sign-up` with new email/password → should succeed, return user data
  - POST `/auth/login` with same credentials → should return JWT token
  - POST `/auth/login` with wrong password → should fail with 401
  - GET `/topics` without token → should succeed (public endpoint)
  - GET `/messages` without token → should fail with 401
- **Status**: ✅ DONE

### 8.4 Messages CRUD Testing ⭐ UPDATED
- **Action**: Test create, read, update, delete operations with NEW validations
- **Details**:
  - POST `/messages` with auth → create message ≤ 240 chars, verify WebSocket broadcast
  - POST `/messages` with text > 240 chars → should fail with 400 error
  - GET `/messages?topicId=X` → filter by topic, verify pagination
  - GET `/messages?topicId=X&dateFrom=2026-06-01&dateTo=2026-06-24` → filter by topic AND date range
  - GET `/messages?sort=createdAt` → sort results
  - PATCH `/messages/:id` with valid text → update, verify ownership
  - PATCH `/messages/:id` with text > 240 chars → should fail with 400
  - PATCH `/messages/:id` as non-owner → should fail with 403
  - DELETE `/messages/:id` as owner → delete message
  - WebSocket listener receives all broadcasts
  - **NEW**: Verify timestamps are stored and returned correctly in ISO format
- **Status**: 🔄 TODO

### 8.5 Frontend Build & Run
- **Action**: Verify Next.js compiles and starts
- **Details**:
  - Commands:
    ```bash
    cd front-end
    npm run build
    npm run dev
    ```
  - Expected: app runs on http://localhost:3000 (or 3001 if port conflict)
  - Check: `/login` page loads
- **Status**: ✅ DONE

### 8.6 Frontend Auth Flow
- **Action**: Test login and sign-up on frontend
- **Details**:
  - Navigate to `/sign-up` → fill form, submit
  - Verify redirect to `/messages` with token stored
  - Verify table loads (WebSocket connects)
  - Logout and navigate to `/login`
  - Log in with created credentials
  - Verify redirect to `/messages`
- **Status**: ✅ DONE

### 8.7 Messages E2E Testing ⭐ UPDATED
- **Action**: Test message creation, filtering (topic + timestamp), real-time updates
- **Details**:
  - Create message (≤ 240 chars) in form → verify in table with correct timestamp
  - Try to create message > 240 chars → verify error shown
  - Change topic filter → table updates
  - **NEW**: Select date range in picker → table shows only messages from that range
  - **NEW**: Clear date filter → table shows all messages again
  - Edit message (update text ≤ 240 chars) → changes reflected
  - Try to edit message with text > 240 chars → verify error shown
  - Delete message → removed from table
  - Open second browser tab, create message in one → other tab updates via WebSocket
  - Pagination: create >20 messages, scroll loads next page
  - **NEW**: Verify timestamps display correctly in both table and create form
- **Status**: 🔄 TODO

### 8.8 Integration Testing
- **Action**: Run full test suite
- **Details**:
  - Backend: `npm run test`
  - Frontend: `npm run test` (if jest configured)
  - Coverage: >80% (backend), >60% (frontend)
- **Status**: 🔄 TODO

---

## Critical Files Summary

**Back-end**:
- `back-end/package.json` — dependencies, scripts
- `back-end/docker-compose.yml` — PostgreSQL service ✅
- `.env.example` — environment template ✅
- `back-end/src/main.ts` — entry point
- `back-end/src/app.module.ts` — root module imports
- `back-end/src/database/database.module.ts` — TypeORM config
- `back-end/src/users/entities/user.entity.ts` — User schema
- `back-end/src/messages/entities/message.entity.ts` — Message schema (with text length constraint)
- `back-end/src/topics/entities/topic.entity.ts` — Topic schema
- `back-end/src/auth/strategies/jwt.strategy.ts` — JWT passport strategy
- `back-end/src/auth/guards/jwt-auth.guard.ts` — Route protection
- `back-end/src/messages/gateways/messages.gateway.ts` — WebSocket broadcasts

**Front-end**:
- `front-end/package.json` — dependencies, scripts
- `front-end/lib/api/client.ts` — Axios API client
- `front-end/context/AuthContext.tsx` — Auth state & methods
- `front-end/app/(auth)/login/page.tsx` — Login page
- `front-end/app/(auth)/sign-up/page.tsx` — Sign-up page
- `front-end/app/(protected)/messages/page.tsx` — Messages page
- `front-end/components/MessagesTable.tsx` — Table with pagination/filtering (with timestamp column)
- `front-end/components/MessageForm.tsx` — Create message form (with char counter)
- `front-end/components/EditMessageModal.tsx` — Edit modal (with char counter)
- `front-end/hooks/useMessagesWebSocket.ts` — WebSocket hook

---

## Implementation Order & Dependencies

**Parallel tracks** (can start in parallel):
- **Backend**: Phases 1–6 (database, modules, auth, tests)
- **Frontend**: Starts after Phase 5 (once API endpoints stable)

**Critical path** (must be sequential):
1. Phase 1: Database + environment ✅ (docker-compose, .env.example)
2. Phase 2: Topics module
3. Phase 3: Users + auth (required for all protected endpoints)
4. Phase 4: Messages module (depends on users, topics, auth, **with text ≤ 240 chars + timestamp filtering**)
5. Phase 5: Module registration + health check
6. Phase 6: Unit tests (including new validation tests)
7. Phase 7: Frontend (after API stable)
8. Phase 8: Verification + E2E testing (including timestamp and character limit tests)

---

## Key Decisions

1. **JWT Bearer Token**: Stateless auth; token expires 24h; no refresh tokens in scope.
2. **WebSocket Event**: All authenticated users hear `messagesUpdated` (broadcast); client filters by topic client-side.
3. **Ownership Check**: `userId` in message PATCH/DELETE guards ownership (403 if mismatch).
4. **Lazy-load**: Frontend fetches paginated messages; next page on scroll; backend provides sort/filter params.
5. **Seed Data**: 20 hard-coded topics; no randomization required (static list simpler).
6. **Error Handling**: API returns 401 (unauth), 403 (forbidden), 400 (validation), 409 (conflict).
7. **Message Text Limit**: Enforced at DB level (VARCHAR 240) and API validation (400 error if exceeded).
8. **Timestamp Filtering**: Messages filtered by `dateFrom` and `dateTo` query parameters (ISO 8601 format).
9. **Timestamp Display**: Messages store `createdAt`/`updatedAt`; displayed in ISO format or localized readable format on frontend.

---

## Scope Exclusions

- Real-time typing indicators (out of scope)
- User roles/permissions (all users equal)
- Message search/full-text (filtered only by topic and timestamp)
- Rate limiting (out of scope)
- Email verification (out of scope)
- Password reset (out of scope)
- Message editing history (out of scope)
