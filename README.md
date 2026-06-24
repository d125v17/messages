# Messages App

A full-stack messaging application with:
- NestJS backend (`back-end/`) for users, topics, messages, JWT auth, and Socket.IO real-time updates
- Next.js frontend (`front-end/`) for login/sign-up, protected messages page, topic filters, and live message updates
- PostgreSQL database managed via Docker Compose

## Prerequisites
- Node.js 18+ and npm
- Docker and Docker Compose

## Setup

1. Start the database

```bash
cd back-end
docker-compose up -d
```

2. Copy environment variables

```bash
cd back-end
cp .env.example .env
```

3. Install dependencies

```bash
cd back-end
npm install
cd ../front-end
npm install
```

## Run the app

### Backend

From the `back-end/` folder:

```bash
npm run start:dev
```

This starts the NestJS API server on `http://localhost:3000`.

### Frontend

From the `front-end/` folder:

```bash
npm run dev
```

This starts the Next.js app on `http://localhost:3000` (or another available port if 3000 is in use).

## Notes

- The frontend uses `NEXT_PUBLIC_API_BASE_URL` from environment variables if configured. By default it points to `http://localhost:3000`.
- Make sure the backend is running before using the frontend so auth and message APIs are available.
- If you change database credentials, update `back-end/.env` and the Docker Compose settings accordingly.

## Useful scripts

### Backend
- `npm run build` - compile TypeScript backend
- `npm run start` - build and run production backend
- `npm run start:dev` - run backend in watch mode
- `npm run seed` - seed topics data

### Frontend
- `npm run dev` - start the Next.js development server
- `npm run build` - build the frontend for production
- `npm run start` - start the built Next.js app

## Production scale considerations

### How would you scale it?
- Run multiple backend API instances behind a load balancer.
- Use a managed PostgreSQL cluster with read replicas to scale read traffic.
- Cache frequently-read data such as topics, recent messages, and user metadata in Redis or an in-memory cache.
- For the frontend, use static rendering or a CDN for public pages and horizontally scale Next.js app servers for authenticated pages.
- Separate concerns into services when needed (API, auth, websocket gateway) to scale independently.

### How would you ensure minimal response time at scale?
- Cache hot read responses close to the application using Redis or CDN edge caching.
- Optimize database queries with indexes on common filters, especially topic and createdAt.
- Use pagination and limit data returned by read endpoints.
- Keep message payloads compact and avoid expensive joins on each request.
- Use HTTP/2, gzip/brotli compression, and connection keep-alive.
- Employ health checks and connection pooling for the database.

### How would you ensure fault tolerance?
- Deploy backend services in multiple availability zones or nodes.
- Use redundant database replicas and automatic failover.
- Persist session or auth state via JWT tokens rather than local in-memory sessions.
- Make the frontend stateless so any instance can serve requests.
- Use retry and circuit-breaker patterns for critical downstream calls, especially database and cache access.
- Monitor container/service health and restart failed instances automatically.

### How would you monitor performance and errors in production?
- Collect metrics with a service like Prometheus/Grafana or a hosted APM provider.
- Track request latency, error rates, throughput, database connection usage, and cache hit/miss ratios.
- Log structured errors and request metadata to a central logging system like ELK/EFK or a hosted SaaS.
- Set alerts for high error rates, slow response times, or resource saturation.
- Add distributed tracing for request flow through frontend, backend, and websocket layers.
- Review logs and dashboards regularly to catch regressions early.
