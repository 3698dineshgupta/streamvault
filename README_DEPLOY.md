# 🚀 Deploying StreamVault to Vercel

This project is configured for a "monorepo" deployment on Vercel.

## 1. Prerequisites
- A **MongoDB Atlas** cluster (Vercel cannot use a local/in-memory database).
- A GitHub account.

## 2. GitHub Push
Run these commands in your project folder:
```bash
git add .
git commit -m "Ready for deployment"
# Create a new repository on GitHub and then:
git remote add origin https://github.com/YOUR_USERNAME/streamvault.git
git branch -M main
git push -u origin main
```

## 3. Vercel Setup
1. Go to [Vercel](https://vercel.com) and click **"Add New" > "Project"**.
2. Import your `streamvault` repository.
3. In the **Build & Development Settings**:
   - **Framework Preset**: Other (or None)
   - **Root Directory**: `./` (Root)
   - **Build Command**: `cd frontend && npm install && npm run build`
   - **Output Directory**: `frontend/build`
4. In **Environment Variables**, add the following:
   - `MONGO_URI`: Your MongoDB Atlas connection string (Critical!)
   - `JWT_SECRET`: A long random string
   - `STREAM_TOKEN_SECRET`: A different long random string
   - `VIDEO_ENCRYPTION_KEY`: A 32-character string (e.g. `12345678901234567890123456789012`)
   - `ADMIN_USERNAME`: `admin` (or your choice)
   - `ADMIN_PASSWORD`: `admin` (or your choice)
   - `FRONTEND_URL`: Your final Vercel domain (e.g. `https://streamvault.vercel.app`)

## 4. Deployment
Click **Deploy**. Vercel will build the React frontend and host the Express backend as a Serverless Function under the `/api` route.

---
**Note:** If you experience timeouts during video streaming, it's because Vercel Serverless Functions have a maximum execution time (10s on free plan). For high-traffic video sites, consider hosting the backend on **Render.com** or **Railway.app**.
