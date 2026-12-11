# Production Deployment Guide — Kowantara News

Recommended production stack for fast Indonesian latency and zero server maintenance:
- **App Hosting:** Vercel (Singapore region `sin1`, configured in `vercel.json`)
- **Database:** Neon PostgreSQL (Singapore `ap-southeast-1`)
- **Media Storage:** Cloudflare R2 (S3-compatible, zero egress fees)
- **DNS, SSL & WAF:** Cloudflare

---

## Step 1 — Set Up Neon PostgreSQL

1. Create a project at [console.neon.tech](https://console.neon.tech) in region **AWS Asia Pacific (Singapore) `ap-southeast-1`**.
2. Copy **both** connection strings from the Neon dashboard:
   - **Pooled connection** (`-pooler` hostname) → `DATABASE_URL`
   - **Direct connection** (non-pooler hostname) → `DIRECT_URL`
3. From your local machine, run migrations and seed the Neon database:
   ```bash
   DATABASE_URL="<NEON_POOLED_URL>" DIRECT_URL="<NEON_DIRECT_URL>" npm run db:deploy
   DATABASE_URL="<NEON_POOLED_URL>" DIRECT_URL="<NEON_DIRECT_URL>" npm run db:seed
   ```
4. *(Optional)* Import live articles, categories, images, and 301 redirects from `kowantaranews.com` directly into Neon (if you also pass the Cloudflare R2 `S3_*` env vars below, all 30 images will upload directly to R2 as WebP!):
   ```bash
   DATABASE_URL="<NEON_POOLED_URL>" DIRECT_URL="<NEON_DIRECT_URL>" npm run import:wp
   ```

---

## Step 2 — Set Up Cloudflare R2 (Persistent Image Uploads)

1. In the **Cloudflare Dashboard → R2 Object Storage**, create a bucket named `kowantara-media`.
2. In the bucket **Settings → Public Access**, attach a custom domain: `media.kowantaranews.com` (or enable the `.r2.dev` public URL).
3. Go to **R2 → Manage R2 API Tokens → Create API Token** with **Object Read & Write** permission on `kowantara-media`.
4. Save:
   - `S3_BUCKET="kowantara-media"`
   - `S3_REGION="auto"`
   - `S3_ENDPOINT="https://<YOUR_CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com"`
   - `S3_ACCESS_KEY_ID="<R2_ACCESS_KEY>"`
   - `S3_SECRET_ACCESS_KEY="<R2_SECRET_KEY>"`
   - `S3_PUBLIC_BASE_URL="https://media.kowantaranews.com"`

---

## Step 3 — Configure Vercel Environment Variables

Generate a strong 64-character session secret:
```bash
openssl rand -hex 32
```

In **Vercel Project → Settings → Environment Variables** (Production), add:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon **Pooled** connection string |
| `DIRECT_URL` | Neon **Direct** connection string |
| `NEXT_PUBLIC_SITE_URL` | `https://kowantaranews.com` |
| `ADMIN_HOSTNAME` | `admin.kowantaranews.com` |
| `TRUST_PROXY_HOST` | `true` |
| `AUTH_SECRET` | Output of `openssl rand -hex 32` |
| `ADMIN_EMAIL` | `admin@kowantaranews.com` |
| `ADMIN_PASSWORD` | Strong initial password (used only on seed) |
| `S3_BUCKET` | `kowantara-media` |
| `S3_REGION` | `auto` |
| `S3_ENDPOINT` | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `S3_ACCESS_KEY_ID` | Your R2 access key |
| `S3_SECRET_ACCESS_KEY` | Your R2 secret key |
| `S3_PUBLIC_BASE_URL` | `https://media.kowantaranews.com` |

*(Remove `DEMO_STATIC_MODE` if you set it during frontend preview.)*

---

## Step 4 — Connect Domains & Cloudflare DNS

1. In **Vercel → Settings → Domains**, add:
   - `kowantaranews.com`
   - `www.kowantaranews.com` (redirect to apex)
   - `admin.kowantaranews.com`
2. In **Cloudflare → DNS**, add the `A` / `CNAME` records Vercel displays.
3. In **Cloudflare → SSL/TLS**, set mode to **Full (strict)**.
4. *(Recommended)* In **Cloudflare → Security → WAF → Rate Limiting Rules**, add a rule protecting `admin.kowantaranews.com/api/auth/login` (e.g. max 10 requests / 10 min per IP).

---

## Step 5 — Post-Deploy Verification

1. Check `https://kowantaranews.com/api/health` → should return:
   ```json
   { "status": "ok", "mode": "postgres", "database": "connected", "storage": "r2-s3" }
   ```
2. Verify `https://kowantaranews.com/admin` returns **404**.
3. Log in at `https://admin.kowantaranews.com`, open **Pengaturan SEO (`/admin/settings/seo`)**, update `URL Situs Utama` to `https://kowantaranews.com`, and **change your admin password**.
4. Submit `https://kowantaranews.com/sitemap.xml` and `https://kowantaranews.com/news-sitemap.xml` in **Google Search Console**.
