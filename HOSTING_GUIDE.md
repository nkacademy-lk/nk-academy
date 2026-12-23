# NK Academy — Online Hosting Guide

Your NK Academy web app is now **cloud-ready**! It supports `PORT`, `NK_DB_PATH`, `NK_ADMIN_PASSWORD`, `HTTPS` cookies, and `/api/health` checks automatically.

Below are the **3 easiest ways** to put your site online with a real **`https://`** link you can share with students & parents on WhatsApp.

---

## Option 1: Render.com (Recommended & Easiest — Free HTTPS Link)

1. **Create a GitHub Repository**
   - Go to [github.com](https://github.com) and create a new **Private** (or Public) repository named `nk-academy`.
   - From this folder (`/home/nuwan/nuwan`), run:
     ```bash
     git init
     git add .
     git commit -m "Initial NK Academy Web LMS"
     git branch -M main
     git remote add origin https://github.com/<YOUR-USERNAME>/nk-academy.git
     git push -u origin main
     ```
2. **Deploy on Render**
   - Sign in at [render.com](https://render.com) with GitHub.
   - Click **New +** → **Web Service** (or **Blueprint** — `render.yaml` is already included!).
   - Select your `nk-academy` repo.
   - Settings (auto-detected):
     - **Runtime:** Python 3
     - **Build Command:** `python3 --version`
     - **Start Command:** `python3 server.py`
     - **Health Check Path:** `/api/health`
   - Under **Environment Variables**, set:
     - `NK_ADMIN_PASSWORD` → choose a strong private password for `mailtonke@gmail.com`!
   - Click **Create Web Service**.
   - In ~1–2 minutes you get a live URL like **`https://nk-academy.onrender.com`**!

> **Important Note on Database Persistence (Free Tier):**
> Render's free tier resets local files when the app restarts/redeploys. When you're ready for real paying students and permanent records, upgrade to a plan with a **Persistent Disk** (mount `/var/data`) and set `NK_DB_PATH=/var/data/nk_academy.db` — OR use **Railway** / **VPS** below.

---

## Option 2: Railway.app (Super Easy + Persistent Volume for SQLite)

1. Push `/home/nuwan/nuwan` to GitHub (same steps as above).
2. Sign in at [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → choose `nk-academy`.
   *(Railway automatically detects `Dockerfile` or `Procfile`!)*
3. In your service:
   - Go to **Volumes** → **Add Volume** → Mount path: **`/data`**.
   - Go to **Variables** → add:
     - `NK_DB_PATH` = `/data/nk_academy.db`
     - `NK_ADMIN_PASSWORD` = *(your strong teacher password)*
   - Go to **Settings** → **Networking** → **Generate Domain** to get your `https://...up.railway.app` URL!

---

## Option 3: Your Own VPS / Cloud Server (Docker)

If you have any Ubuntu VPS (DigitalOcean, Hetzner, Oracle Free Tier, etc.):

```bash
docker build -t nk-academy .
docker run -d \
  --name nk-academy \
  --restart unless-stopped \
  -p 8080:8080 \
  -e NK_ADMIN_PASSWORD="YourStrongPasswordHere" \
  -v /opt/nk-academy-data:/data \
  nk-academy
```
Your SQLite database is safely stored on the host at `/opt/nk-academy-data/nk_academy.db`. Put Nginx/Caddy in front for HTTPS + custom domain!

---

## Connecting a Custom Domain (e.g., `nkacademy.lk` or `www.nkacademy.com`)

1. Buy your domain (e.g. from LK Domain Registry or Cloudflare/Namecheap).
2. In Render / Railway → **Settings → Custom Domains** → add `nkacademy.lk`.
3. Add the DNS `CNAME` / `A` record shown by your host.
4. Free SSL (`https://`) activates automatically!

---

## Pre-Launch Security Checklist

- [ ] Set a strong `NK_ADMIN_PASSWORD` environment variable before first boot.
- [ ] Log in as Teacher (`mailtonke@gmail.com`) and verify **Settings** (phones, email, teacher name/title for certificates).
- [ ] Replace the sample YouTube lesson links with your own uploaded YouTube video links.
- [ ] Remove or update the demo students (`kavindu@student.nk`, etc.) before inviting real classes.
- [ ] Enable a **Persistent Disk / Volume** (`/data`) so student records, badges & certificates never reset.
