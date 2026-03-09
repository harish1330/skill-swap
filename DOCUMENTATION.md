# SkillSwap – Final Year Project Documentation

## Project Overview
**SkillSwap** is a web platform where users exchange skills with each other (no money). Users create a profile with **skills they offer** and **skills they want**, browse other users, send **exchange requests**, accept/deny requests, and chat after acceptance. The system also supports **bot accounts** for demo/testing which auto-accept requests and reply via chat.

---

## Abstract
SkillSwap is a skill-exchange web application designed to connect learners and mentors for peer-to-peer knowledge sharing. Users register and maintain a profile describing the skills they can teach and the skills they want to learn. The platform provides a browsing and matching experience, allowing users to discover suitable partners, initiate exchange requests, and manage exchanges through accept/deny workflows. Once an exchange is accepted, participants can communicate through in-app messaging to coordinate sessions and learning goals. The project is implemented with a React (Vite) frontend and a FastAPI backend connected to MongoDB, offering a secure JWT-based authentication flow, modular APIs, and a clean UI with responsive layouts and animations.

---

## Technology Stack
- **Frontend**: React + Vite
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Auth**: JWT (Bearer token)
- **API docs**: Swagger/OpenAPI (`/docs`)

---

## Modules (for documentation / viva)

### 1) Authentication Module
- **Registration**: create user account
- **Login**: returns JWT access token
- **Session management**: frontend stores token in `localStorage`
- **Endpoints**
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`

### 2) User Profile Module
- Profile fields: name, email, location, bio, skills offered, skills wanted, avatar URL
- **Endpoints**
  - `PUT /api/users/me`
  - `GET /api/users/{id}`

### 3) Browse & Search Module
- Browse all users (except self)
- Search by skill offer/want (backend filter)
- **Endpoints**
  - `GET /api/users/browse`
  - `GET /api/users/search?offer=...&want=...`

### 4) Matching Module (Suggestions)
- Suggest users based on overlap between your wanted skills and their offered skills (and vice-versa)
- **Endpoint**
  - `GET /api/matches/suggestions`

### 5) Swap / Exchange Request Module
- Send exchange request: “I will teach X” and “I want to learn Y”
- Receiver can accept/deny, status updates are stored
- **Endpoints**
  - `POST /api/swaps`
  - `GET /api/swaps`
  - `PATCH /api/swaps/{id}`

### 6) Messaging / Chat Module
- Messages belong to a swap (exchange)
- Users can only view/send messages for their swaps
- **Endpoints**
  - `POST /api/messages`
  - `GET /api/messages?swap_id=...`

### 7) Bot / Demo Automation Module (optional)
- Bot users exist in MongoDB (`is_bot=true`)
- When a request is sent to a bot, server **auto-accepts** and sends an auto message
- **Dev seed endpoints** (disabled by default)
  - `POST /api/dev/seed-bots`
  - `POST /api/dev/seed-test-users`

### 8) Database Module
Collections:
- `users`
- `swap_requests`
- `messages`
- `sessions` (if used)

---

## System Architecture (high level)
1. **React UI** calls FastAPI endpoints via `VITE_API_URL`
2. **FastAPI** validates JWT token (Bearer) and runs business logic
3. **MongoDB** stores users, swaps, and messages

---

## How to Run and Show Backend (for evaluation)

### Prerequisites
- Python 3.10+ recommended
- Node.js 18+ recommended
- MongoDB running locally OR MongoDB Atlas

### Backend Setup
1. Create/edit `.env` in project root:
   - `MONGO_URL="mongodb://localhost:27017"`
   - `DB_NAME="test_database"`
   - `CORS_ORIGINS=*`
   - `JWT_SECRET_KEY=your_secret_key_here` (recommended for production)

2. Run backend:
```bash
uvicorn server:app --reload
```

3. Show API docs to your panel:
- Open: `http://127.0.0.1:8000/docs`
- Demonstrate register/login, browse users, swaps, messages.

### Frontend Setup
1. In `frontend/.env` set:
   - `VITE_API_URL=http://127.0.0.1:8000/api`

2. Run frontend:
```bash
cd frontend
npm install
npm run dev
```

3. Open:
- `http://localhost:5173`

---

## Add Test Users (so Browse Skills has real users)
These create real MongoDB users with known credentials.

1. In backend `.env` add:
- `ALLOW_DEV_SEED=true`

2. Restart backend.

3. Seed users:
- `POST /api/dev/seed-test-users`
- `POST /api/dev/seed-bots` (optional)

Seeded test users password:
- `Test@123`

---

## How to Show MongoDB Data (Compass)
1. Open MongoDB Compass.
2. Connect using:
   - `mongodb://localhost:27017`
3. Select DB: `test_database`
4. Open collections:
   - `users`
   - `swap_requests`
   - `messages`

---

## How Others Can Access the Website

### Option A (Local network demo)
If both devices are on the same Wi‑Fi:
1. Run backend on your PC and bind to all interfaces:
```bash
uvicorn server:app --host 0.0.0.0 --port 8000
```
2. Allow firewall for port 8000.
3. Find your PC IP (e.g. `192.168.1.10`).
4. Set frontend API URL to:
   - `VITE_API_URL=http://192.168.1.10:8000/api`
5. Run frontend and share the frontend URL (or deploy frontend).

### Option B (Deploy – recommended for external access)
1. **MongoDB Atlas** for database
2. Deploy **FastAPI** (Render/Railway/Fly.io)
3. Deploy **Frontend** (Vercel/Netlify)
4. Set `VITE_API_URL=https://your-backend-domain/api`
5. Set backend `CORS_ORIGINS=https://your-frontend-domain`

---

## Project Deliverables
- Source code (frontend + backend)
- Database schema/collections
- API documentation screenshots (`/docs`)
- UI screenshots (Dashboard, Browse, Profile, Request modal)
- Test data (seeded users)

