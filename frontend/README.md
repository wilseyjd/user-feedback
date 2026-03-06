# Feedback Hub — Frontend

React + TypeScript + Tailwind frontend for the Feedback Hub application.

## Setup

### Prerequisites
- Node.js 20+

### Install

```bash
npm install
```

### Environment

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set `VITE_API_URL` to your backend URL (e.g., `http://localhost:8000/api/v1` for local dev).

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Build

```bash
npm run build
```

## Architecture

- **React 18** + **React Router v6** — pages and navigation
- **Zustand** — auth state (token + user), filter state
- **Axios** — API client with JWT interceptor
- **Tailwind CSS** — utility-first styling
- **DOMPurify** — client-side Markdown sanitization before render
- **react-helmet-async** — OG meta tags per page

## Key behaviors

### Authentication
- JWT stored in `localStorage` and Zustand store
- 401 responses clear auth and redirect to login
- Welcome modal shown once after first login (Zustand persisted flag)

### Voting
- Optimistic UI: vote count updates immediately, reverts on error
- Vote balance pill in header always shows current balance
- VoteButton has 4 visual states: default, voted, no balance, loading

### Duplicate detection
- Debounced 300ms after title input changes (min 5 chars)
- Calls `/feedback/similar` and shows `SimilarItemsAlert` inline
- User can dismiss suggestions and continue with their submission

## Deployment

Deploy to Vercel. Set `VITE_API_URL` environment variable in Vercel project settings.

Only `VITE_` prefixed variables are exposed to the browser — never put secrets here.
