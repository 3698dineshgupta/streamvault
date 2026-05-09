# 🎬 StreamVault — Secure Proxy Video Streaming Platform

A Netflix/Prime Video-style streaming platform with proxy-based video delivery
that hides your real storage URLs from clients. Built with Node.js, Express,
React, MongoDB, and Video.js.

---

## 🏗️ Architecture Overview

```
Client Browser
     │
     │  /api/stream/:encryptedId?token=abc123
     ▼
Express Backend  ──►  Decrypts video ID
     │               Verifies HMAC token
     │               Decrypts source URL (never leaves server)
     │               Fetches video from private storage
     │               Pipes chunks to client
     ▼
Private Storage (S3 / local / CDN)
```

**The client NEVER sees your real video URLs.** All stream tokens expire (default 1 hour).

---

## 📁 Folder Structure

```
streamvault/
├── backend/
│   ├── server.js                  # Express app entry point
│   ├── .env.example               # Environment variables template
│   ├── package.json
│   ├── routes/
│   │   ├── stream.js              # Proxy stream routes
│   │   ├── videos.js              # Video metadata routes
│   │   ├── auth.js                # Auth routes
│   │   └── admin.js               # Admin panel routes
│   ├── controllers/
│   │   ├── streamController.js    # ⭐ Core proxy streaming logic
│   │   ├── videoController.js     # Video CRUD
│   │   ├── authController.js      # JWT auth
│   │   └── adminController.js     # Admin operations
│   ├── middleware/
│   │   └── auth.js                # JWT verification middleware
│   ├── models/
│   │   ├── Video.js               # MongoDB Video schema
│   │   └── User.js                # MongoDB User schema
│   └── utils/
│       ├── tokenUtils.js          # JWT + stream token + encryption
│       └── hls-converter.js       # ffmpeg HLS conversion utility
└── frontend/
    ├── package.json
    ├── tailwind.config.js
    ├── .env.example
    └── src/
        ├── App.jsx
        ├── index.js
        ├── index.css
        ├── components/
        │   ├── Navbar.jsx
        │   ├── VideoCard.jsx       # Lazy-loading thumbnail cards
        │   ├── VideoRow.jsx        # Scrollable carousel rows
        │   ├── VideoPlayer.jsx     # Video.js player (secured)
        │   └── HeroBanner.jsx      # Hero/featured banner
        ├── pages/
        │   ├── HomePage.jsx        # Main feed
        │   ├── WatchPage.jsx       # Player page
        │   ├── SearchPage.jsx      # Search results
        │   ├── LoginPage.jsx       # Auth
        │   ├── CategoryPage.jsx    # Category browse
        │   └── AdminPage.jsx       # Admin panel
        ├── context/
        │   └── AuthContext.jsx     # React auth context
        └── utils/
            └── api.js              # Axios API client
```

---

## ⚡ Quick Start in VS Code

### Prerequisites
- Node.js 18+
- MongoDB running locally (or MongoDB Atlas URI)
- VS Code with optional extensions: ESLint, Prettier, Thunder Client

### Step 1: Clone / Open

Open the `streamvault/` folder in VS Code.

### Step 2: Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your values (see Environment Variables below)
npm install
npm run dev
```

Backend starts at: http://localhost:5000

### Step 3: Frontend Setup

Open a **second terminal** in VS Code:

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

Frontend starts at: http://localhost:3000

### Step 4: Create Admin User

Use Thunder Client, Postman, or curl:

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","email":"admin@example.com","password":"yourpassword"}'

# Manually set role to admin in MongoDB:
# In MongoDB shell or Compass:
db.users.updateOne({email:"admin@example.com"}, {$set:{role:"admin"}})
```

Then sign in at http://localhost:3000/login and visit http://localhost:3000/admin

---

## 🌍 Environment Variables

### Backend `.env`

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/streamvault` |
| `JWT_SECRET` | Auth token signing key | **change this!** |
| `STREAM_TOKEN_SECRET` | Stream token HMAC key | **change this!** |
| `TOKEN_EXPIRY` | Stream token TTL (seconds) | `3600` |
| `VIDEO_ENCRYPTION_KEY` | AES key for URL encryption (32 chars) | **change this!** |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:3000` |
| `PRIVATE_STORAGE_URL` | Base URL of private video storage | — |
| `RATE_LIMIT_MAX` | Max requests per window | `100` |

### Frontend `.env`

| Variable | Description |
|----------|-------------|
| `REACT_APP_API_URL` | Backend API base URL |

---

## 🔒 Security Features

### Proxy Streaming
The real video URL is **never sent to the browser**. Flow:
1. Client requests `/api/stream/url/:slug` → gets encrypted ID + HMAC token
2. Token encodes: videoId, userId, expiry
3. Client requests `/api/stream/:encryptedId?token=...`
4. Backend verifies token, decrypts video ID, decrypts source URL, pipes video

### Token System
- **Stream tokens**: HMAC-SHA256 signed, expire in 1 hour (configurable)
- **Auth tokens**: Standard JWT, expire in 7 days
- Tokens are video-specific (can't reuse a token for a different video)

### URL Encryption
- Video source URLs stored AES-256-CBC encrypted in MongoDB
- MongoDB field excluded from all queries with `select: false`
- Only decrypted server-side when proxying

### Other Protections
- Helmet.js security headers
- CORS restricted to frontend origin only
- Anti-hotlinking middleware (checks Referer header)
- Rate limiting: global (100 req/15min) + streaming (30 req/min)
- Right-click disabled on video player
- Download button removed from Video.js

---

## 🎬 HLS Streaming Setup

### Convert MP4 to HLS with ffmpeg

```bash
# Install ffmpeg
# Ubuntu: sudo apt install ffmpeg
# macOS: brew install ffmpeg

# Convert single file
node backend/utils/hls-converter.js input.mp4 ./output/my-video/

# This creates:
# output/my-video/my-video.m3u8
# output/my-video/my-video_000.ts
# output/my-video/my-video_001.ts
# ...
```

### Add HLS Video via Admin Panel
1. Go to `/admin` → Add Video
2. Set Stream Type: **HLS**
3. Source URL: `https://your-storage.com/my-video/my-video.m3u8`

The backend will proxy the manifest AND all `.ts` segments, rewriting segment URLs.

---

## 📡 API Reference

### Stream API
```
GET /api/stream/url/:slug          → Get secure stream URL (requires auth or guest)
GET /api/stream/:encryptedId       → Proxy MP4 stream (requires valid token)
GET /api/stream/hls/:encryptedId   → Proxy HLS manifest
GET /api/stream/segment/:id/:seg   → Proxy HLS segment
```

### Video API
```
GET /api/videos                    → List videos (filter by category, sort, page)
GET /api/videos/search?q=term      → Full-text search
GET /api/videos/recent             → Recently added
GET /api/videos/categories         → List all categories
GET /api/videos/:slug              → Single video metadata
PUT /api/videos/progress/:slug     → Save watch progress (auth required)
```

### Auth API
```
POST /api/auth/register            → Register
POST /api/auth/login               → Login
GET  /api/auth/me                  → Current user (auth required)
GET  /api/auth/continue-watching   → Continue watching list (auth required)
```

### Admin API (all require admin JWT)
```
GET    /api/admin/videos           → List all videos
POST   /api/admin/videos           → Add video (source URL encrypted automatically)
PUT    /api/admin/videos/:id       → Update video
DELETE /api/admin/videos/:id       → Delete video
POST   /api/admin/videos/:id/generate-link  → Generate secure stream link
```

---

## 🐳 Production Deployment

### With PM2 (recommended)

```bash
npm install -g pm2
cd backend
NODE_ENV=production pm2 start server.js --name streamvault-api
```

### Frontend Build

```bash
cd frontend
npm run build
# Serve the build/ folder with nginx or express static
```

### Nginx Config (reverse proxy)

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /var/www/streamvault/frontend/build;
        try_files $uri /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_buffering off;             # Critical for streaming
        proxy_read_timeout 3600s;        # Long timeout for streams
    }
}
```

---

## 🛠️ VS Code Recommended Extensions

- **ESLint** — Code linting
- **Prettier** — Code formatting
- **Thunder Client** — API testing (like Postman)
- **MongoDB for VS Code** — Browse your database
- **Tailwind CSS IntelliSense** — Autocomplete Tailwind classes
- **Auto Rename Tag** — JSX tag editing

### Launch Configuration (`.vscode/launch.json`)

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Backend Dev",
      "program": "${workspaceFolder}/backend/server.js",
      "envFile": "${workspaceFolder}/backend/.env"
    }
  ]
}
```

---

## 🎯 Adding Sample Videos

In the Admin panel (`/admin`), add a video with:

```
Title:      Big Buck Bunny
Slug:       big-buck-bunny
Source URL: https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4
Thumbnail:  https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Camponotus_flavomarginatus_ant.jpg/640px-Camponotus_flavomarginatus_ant.jpg
Type:       mp4
Category:   Demo
Duration:   596
```

The source URL is encrypted before storage, and the client only ever receives an expiring proxy URL.

---

## 📄 License

MIT — for personal and commercial use.
