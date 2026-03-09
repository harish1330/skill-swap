# SkillSwap: MongoDB & Deployment

## How to see the database in MongoDB

Your app stores data in MongoDB. Here are ways to view it:

### 1. MongoDB Compass (GUI)

1. Download [MongoDB Compass](https://www.mongodb.com/products/compass).
2. Connect using the same connection string as in your `.env`:
   - `MONGO_URL` (e.g. `mongodb://localhost:27017` or a MongoDB Atlas URI).
3. Select the database name from `.env` (`DB_NAME`).
4. You’ll see collections such as:
   - **users** – registered users (name, email, skills_offer, skills_wanted, etc.)
   - **swap_requests** – skill exchange requests (sender_id, receiver_id, skill_offered, skill_requested, status, message)
   - **messages** – chat messages for accepted swaps
   - **sessions** – scheduled sessions (if used)

Click a collection to browse documents. Use the filter bar to query (e.g. `{ "status": "pending" }` for pending swaps).

### 2. MongoDB Atlas (cloud)

If you use [MongoDB Atlas](https://www.mongodb.com/cloud/atlas):

1. Log in to Atlas → your project → **Database**.
2. Click **Browse Collections** on your cluster.
3. Choose the database and collection to view/edit documents.

### 3. Command line (mongosh)

If MongoDB is installed locally:

```bash
mongosh
use YOUR_DB_NAME   # same as DB_NAME in .env
db.users.find().pretty()
db.swap_requests.find().pretty()
```

Replace `YOUR_DB_NAME` with the value of `DB_NAME` in your `.env`.

---

## How to deploy the site on the web

You have a **frontend** (React/Vite) and a **backend** (FastAPI) that need to run and connect to MongoDB.

### Option A: Separate hosting (recommended)

1. **Database**
   - Use [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free tier).
   - Create a cluster, get the connection URI, and set it in your backend env as `MONGO_URL`.
   - Set `DB_NAME` (e.g. `skillswap`).

2. **Backend (FastAPI)**
   - Deploy to [Render](https://render.com), [Railway](https://railway.app), or [Fly.io](https://fly.io).
   - Set environment variables: `MONGO_URL`, `DB_NAME`, `JWT_SECRET_KEY`, `CORS_ORIGINS` (e.g. `https://your-frontend.vercel.app`).
   - Build command: none (run Python).
   - Start command: `uvicorn server:app --host 0.0.0.0 --port 8000` (or as required by the platform).
   - Note the backend URL (e.g. `https://your-app.onrender.com`).

3. **Frontend (React/Vite)**
   - Deploy to [Vercel](https://vercel.com) or [Netlify](https://netlify.com).
   - Set **environment variable**: `VITE_API_URL=https://your-backend-url.com/api` (your real backend URL from step 2).
   - Build; the frontend will call the deployed API.

### Option B: All-in-one (e.g. Render)

- Create a **Web Service** for the backend (Python, `uvicorn server:app --host 0.0.0.0 --port $PORT`).
- Create a **Static Site** for the frontend (build command: `npm run build`, publish `dist/`).
- Set `VITE_API_URL` to the backend service URL + `/api`.

### After deployment

- Use **HTTPS** for both frontend and backend.
- Set `CORS_ORIGINS` on the backend to your frontend origin(s) only.
- Use a strong random `JWT_SECRET_KEY` in production.
- To see live data, use MongoDB Compass or Atlas with your production `MONGO_URL` and `DB_NAME`.
