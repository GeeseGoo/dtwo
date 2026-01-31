# Settings Management System

A full-stack CRUD application for storing schemaless JSON settings with a React UI and an Express + Prisma API.

## Quick start (Docker)

```bash
docker compose up --build
```

- UI: http://localhost:5173
- API health: http://localhost:8080/health

## Local development

### Backend

```bash
cd backend
npm install
npm run prisma:generate
DATABASE_URL="file:./dev.db" npm run db:push
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:8080`.

## API quick reference

- `POST /settings` - create a settings document (schemaless JSON)
- `GET /settings?limit=10&offset=0` - list settings (paged)
- `GET /settings/:uid` - read a single settings document
- `PUT /settings/:uid` - replace a settings document
- `DELETE /settings/:uid` - delete a document (idempotent)

## Notes

- SQLite is used for persistence via Prisma. Docker runs the database in a named volume.
- Settings JSON is stored as a string in SQLite and parsed on read.
- The UI expects the API at `/api` (proxied by Nginx in Docker, Vite in dev).
