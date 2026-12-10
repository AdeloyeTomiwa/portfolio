# Deploying the portfolio

A step-by-step checklist to put the site live. Work through it top to bottom; every step ends
with a **Check** so you know it worked before moving on.

| Part                                                | Runs on              | Address                                                                  |
| --------------------------------------------------- | -------------------- | ------------------------------------------------------------------------ |
| Website + admin panel (one React app, pre-rendered) | Vercel               | `https://<your-site>.vercel.app` (custom domain optional)                |
| API (FastAPI, Docker)                               | Render               | `https://portfolio-api.onrender.com` (reached through the site's `/api`) |
| Database (PostgreSQL 18)                            | Neon                 | private connection string                                                |
| Images and CV                                       | Cloudinary           | `res.cloudinary.com/...`                                                 |
| Email                                               | Resend               | needs a domain you own (optional at first)                               |
| Spam check                                          | Cloudflare Turnstile | widget on the contact form                                               |
| Tests, deploys, backups                             | GitHub Actions       | `.github/workflows/`                                                     |
| Uptime alerts                                       | UptimeRobot          | emails you if something is down                                          |

Everything above has a free tier.

**How the pieces connect.** Vercel serves the website and the admin panel (`/admin`), and
**proxies every `/api/*` request to Render** (`dist/vercel.json`, written by the build from
`API_ORIGIN`, together with the security headers). The browser only ever talks to your Vercel
address, which means:

- the admin login cookie is first-party, so it works on `*.vercel.app` without buying a domain
- there is no cross-origin setup in the browser
- the security policy simply allows `'self'`

The site is uploaded as static files, so the Python API runs on Render.

---

## 0. Before you start

You need:

- the code on GitHub (`https://github.com/AdeloyeTomiwa/portfolio`)
- Chrome installed (the build uses it to pre-render pages)
- a password manager for the secrets below (never commit them, never paste them in chat)

Keep a private note in the password manager and fill it in as you go:

```
SITE_URL             https://<your-site>.vercel.app
API_ORIGIN           https://portfolio-api.onrender.com
NEON_DIRECT_URL      postgresql://...neon.tech/portfolio?sslmode=require
ADMIN_EMAIL / ADMIN_PASSWORD
CLOUDINARY_URL       cloudinary://<key>:<secret>@<cloud_name>
RESEND_API_KEY       re_...                      (once you have a domain)
TURNSTILE_SITE_KEY / TURNSTILE_SECRET
RENDER_DEPLOY_HOOK   https://api.render.com/deploy/srv-...?key=...
VERCEL_TOKEN / VERCEL_ORG_ID / VERCEL_PROJECT_ID
BACKUP_PASSPHRASE
```

Generate random secrets with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

---

## 1. Vercel project (reserve the address)

```powershell
cd frontend
npx vercel login                                   # opens the browser: sign up / allow access
npx vercel project add <your-site>                 # e.g. adeloyetomiwa -> adeloyetomiwa.vercel.app
npx vercel link --yes --project <your-site>        # links frontend/ to it (.vercel/, git-ignored)
```

If the name is taken, try another; it becomes `https://<your-site>.vercel.app` (`SITE_URL`).
`frontend/.vercel/project.json` holds the project and team ids (`VERCEL_PROJECT_ID`,
`VERCEL_ORG_ID`). Don't connect the GitHub repo in Vercel's UI: deploys are built where Chrome is
available (your computer or GitHub Actions) so pages get pre-rendered.

**Check:** <https://vercel.com/dashboard> lists the project.

---

## 2. Database: Neon

1. Sign up at <https://neon.tech>.
2. **Create project**: Postgres **18** (the default), region **AWS Europe Central 1
   (Frankfurt)**. That's the closest to Lagos, and the same as the API in step 4.
3. The default database name (`neondb`) is fine.
4. **Connect**: turn **Connection pooling off**, copy the string → `NEON_DIRECT_URL`.

**Check:** Neon's SQL Editor runs `select 1;`.

---

## 3. Media: Cloudinary

1. Sign up at <https://cloudinary.com> (free plan).
2. **Dashboard → API Keys**: copy the **API environment variable**
   (`cloudinary://123456:abcDEF@your-cloud`) → `CLOUDINARY_URL`.

Without it, uploads (CV, photos) are written to the API container's disk, which Render wipes
on every deploy.

**Check:** the dashboard shows your cloud name.

---

## 4. API: Render

1. Sign up at <https://render.com> with GitHub and allow access to the `portfolio` repo.
2. **New → Blueprint** → pick the repo. Render reads `render.yaml` and proposes the
   `portfolio-api` web service. Fill in:

   | Variable                                           | Value                                                      |
   | -------------------------------------------------- | ---------------------------------------------------------- |
   | `DATABASE_URL`                                     | `NEON_DIRECT_URL`                                          |
   | `FRONTEND_ORIGINS`                                 | `SITE_URL` (add your custom domain later, comma-separated) |
   | `CLOUDINARY_URL`                                   | from step 3                                                |
   | `TURNSTILE_SECRET`                                 | from step 5 (leave empty for now; add it then)             |
   | `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `EMAIL_FROM` | empty until you set up Resend (step 6)                     |

   `JWT_SECRET` and `IP_HASH_SECRET` are generated by Render; `ENVIRONMENT=production` comes
   from the file.

3. **Apply.** The first deploy builds `backend/Dockerfile`, runs the migrations, and starts the
   API (3–6 minutes). The service URL is usually `https://portfolio-api.onrender.com`
   (Render adds a suffix if the name is taken). That URL is `API_ORIGIN`.
4. **Logs**: lines starting with `Production config:` name missing settings. Those for Resend and
   Turnstile are expected until steps 5–6; any others must be fixed under **Environment**.
5. **Settings → Deploy Hook**: copy it → `RENDER_DEPLOY_HOOK` (treat it like a password).

**Check:** `<API_ORIGIN>/api/v1/health` returns `{"status":"ok", ..., "database":"ok"}`.

> **Free plan:** the API sleeps after 15 minutes idle and takes ~1 minute to wake; Vercel's
> proxy can give up before that, so the first request after a long pause can fail once. The
> 5-minute uptime check (step 9) keeps it awake. The Starter plan removes this entirely.

---

## 5. Spam protection: Cloudflare Turnstile

1. Sign up at <https://dash.cloudflare.com> (free).
2. **Turnstile → Add widget**: name `portfolio`, hostname `<your-site>.vercel.app` (plus your
   custom domain later), mode **Managed**.
3. **Site Key** → `TURNSTILE_SITE_KEY` (public, used at build time). **Secret Key** →
   `TURNSTILE_SECRET`: set it on Render (Environment → save; it redeploys).

**Check:** Render logs no longer mention `TURNSTILE_SECRET`.

---

## 6. Email: Resend (needs a domain you own)

Resend only delivers to other people from a domain you've verified. Until then, contact messages
are still saved and visible in **Admin → Messages**; you just don't get an email.

1. Sign up at <https://resend.com> → **Domains → Add domain** (your domain), region
   **eu-west-1**.
2. Add the DNS records it shows (MX + SPF TXT on `send.`, DKIM TXT on `resend._domainkey.`,
   optional DMARC), then **Verify**.
3. **API Keys → Create** (Sending access) → `RESEND_API_KEY`.
4. On Render set `RESEND_API_KEY`, `CONTACT_TO_EMAIL` (your inbox) and
   `EMAIL_FROM` = `Oluwatomiwa Adeloye <hello@yourdomain.dev>`.

Visitors' messages arrive with **Reply-To** set to them, so you can just hit reply.

**Check:** send yourself a message through the live form (after step 7).

---

## 7. Content, admin account and first deploy (from your computer)

Put the production values in `backend/.env.production`. Files matching `.env.*` are
git-ignored, so it is never committed. Only you open and edit this file.

```
DATABASE_URL=<NEON_DIRECT_URL>
CLOUDINARY_URL=<CLOUDINARY_URL>
ADMIN_EMAIL=<ADMIN_EMAIL>
ADMIN_PASSWORD=<ADMIN_PASSWORD>      # 12+ characters; a generated passphrase is best
```

Create the tables, load your content and create the owner login. `scripts/with_env.py` runs a
command with the values from `.env.production`, without printing them:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python scripts/with_env.py .env.production alembic upgrade head   # Render also runs this on start
python scripts/with_env.py .env.production python -m app.seed     # safe to re-run
python scripts/with_env.py .env.production python -m app.create_admin   # re-run to reset the password
```

Build (pre-rendered against the live API) and deploy the website + admin:

```powershell
cd ..\frontend
$env:API_ORIGIN = "<API_ORIGIN>"          # e.g. https://portfolio-api.onrender.com
$env:SITE_URL = "<SITE_URL>"; $env:VITE_SITE_URL = $env:SITE_URL
$env:VITE_TURNSTILE_SITE_KEY = "<TURNSTILE_SITE_KEY>"   # empty = no widget
$env:PRERENDER = "1"
npm run build
Copy-Item -Recurse -Force .vercel dist\.vercel   # dist/ is uploaded as-is
cd dist; npx vercel deploy --prod --yes; cd ..
```

**Check:**

- `SITE_URL` shows the site with your photo and projects. _View source_ shows real content.
- `<SITE_URL>/api/v1/health` returns `"ok"` (the proxy works).
- `<SITE_URL>/admin`: log in, reload (you stay signed in), and upload your CV under
  **Profile**.

---

## 8. Automatic deploys and backups (GitHub Actions)

> Your GitHub account currently can't run Actions ("account locked due to a billing issue").
> Fix that at <https://github.com/settings/billing> first. Until then, deploy with step 7's
> commands; Render redeploys the API by itself on every push to `main`.

GitHub repo → **Settings**:

1. **Environments → New environment** `production` → **secrets**:

   | Secret                   | Value                                                                      |
   | ------------------------ | -------------------------------------------------------------------------- |
   | `RENDER_DEPLOY_HOOK_URL` | `RENDER_DEPLOY_HOOK`                                                       |
   | `VERCEL_TOKEN`           | Vercel → **Account settings → Tokens → Create**                            |
   | `VERCEL_ORG_ID`          | `orgId` in `frontend/.vercel/project.json`                                 |
   | `VERCEL_PROJECT_ID`      | `projectId` in `frontend/.vercel/project.json`                             |
   | `BACKUP_DATABASE_URL`    | `NEON_DIRECT_URL`                                                          |
   | `BACKUP_PASSPHRASE`      | a new long random string. **If you lose it, the backups can't be opened.** |

2. **Secrets and variables → Actions → Variables** (repository):

   | Variable             | Value               |
   | -------------------- | ------------------- |
   | `DEPLOY_ENABLED`     | `true`              |
   | `API_URL`            | `API_ORIGIN`        |
   | `SITE_URL`           | `SITE_URL`          |
   | `TURNSTILE_SITE_KEY` | from step 5         |
   | `ANALYTICS_DOMAIN`   | optional, see below |

3. In Render, set **Settings → Auto-Deploy** to **Off**, so only tested commits deploy.
4. **Actions → CI → Run workflow** on `main`.

Each push to `main` then runs:

1. Tests: `backend`, `frontend`, `e2e`.
2. **Deploy API**: Render deploys that exact commit, and the job waits until `/health`
   reports it.
3. **Deploy site + admin**: builds and pre-renders against the live API, uploads to
   Vercel, then checks the pages and the `/api` proxy.

**Analytics (optional).** Plausible (<https://plausible.io>) is cookie-free and paid after a
30-day trial.

- Add your site there.
- Create the goals `cv_download`, `hire_me_click` and `contact_submit`.
- Set `ANALYTICS_DOMAIN` to the site's domain.

**Check:** all jobs green.

---

## 9. Uptime monitoring: UptimeRobot

| Endpoint              | What it checks                                                 |
| --------------------- | -------------------------------------------------------------- |
| `/api/v1/health/live` | the API process answers (no database query, so Neon can sleep) |
| `/api/v1/health`      | API **and** database (`503` if the DB is down)                 |

1. Sign up at <https://uptimerobot.com> (free).
2. Add three monitors:

   | Type                            | Name           | URL                               | Interval |
   | ------------------------------- | -------------- | --------------------------------- | -------- |
   | HTTP(s)                         | API            | `<API_ORIGIN>/api/v1/health/live` | 5 min    |
   | HTTP(s)                         | API + database | `<API_ORIGIN>/api/v1/health`      | 60 min   |
   | Keyword (exists): `Oluwatomiwa` | Website        | `<SITE_URL>`                      | 5 min    |

3. Alert contacts: your email, plus the mobile app for push alerts.

The 5-minute API check also keeps the free Render service awake.

**Check:** all three monitors **Up**.

---

## 10. Custom domain (optional, any time)

1. Vercel → project → **Settings → Domains → Add** → follow its DNS instructions (an A or
   CNAME record at your registrar). HTTPS is issued automatically.
2. Render → `FRONTEND_ORIGINS` = `https://yourdomain.dev,<SITE_URL>`.
3. Turnstile widget → add the hostname.
4. Update `SITE_URL` (GitHub variable and your build commands) and redeploy, so canonical URLs
   and the sitemap use the domain.
5. Now Resend can be set up (step 6).

The API can stay at `onrender.com`: visitors never see it, because it is reached through
`/api` on your domain.

---

## 11. Backups

There are three layers, fastest first:

1. **Neon point-in-time restore.** **Branches → Restore** rolls the database back to a moment
   before a mistake. The history window depends on your plan.
2. **Daily encrypted dump (`backup.yml`).**
   - **When:** every day at 02:17 UTC, once Actions run.
   - **What:** `pg_dump`, checked with `pg_restore --list`, AES-256 encrypted with
     `BACKUP_PASSPHRASE`, kept as an artifact for **30 days**.
   - **Manual run:** **Actions → Backup → Run workflow**.
3. **Your own copy.** Once a month, download the latest backup artifact and keep it off GitHub
   and Neon.

**Restore a dump.** You need Docker. Restore into a fresh database first (a new Neon branch,
or a local one) and check it.

```powershell
docker run --rm -it -v "${PWD}:/work" -w /work postgres:18-alpine sh -c '
  apk add --no-cache gnupg >/dev/null &&
  gpg --decrypt --output restore.dump portfolio-<date>.dump.gpg &&
  pg_restore --no-owner --no-privileges --clean --if-exists --dbname="<TARGET_DATABASE_URL>" restore.dump &&
  rm restore.dump'
```

Practise the restore once a quarter into the local docker-compose Postgres (port 5433).

Not covered by the database backup:

- Cloudinary files. Keep the originals of your CV and images.
- Secrets. Those are in your password manager.

GitHub pauses scheduled workflows after 60 days without repo activity. It emails you first.

---

## Redeploying

| You changed                               | What to do                                                                                                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code                                      | Push or merge to `main` → tests → automatic deploy (until Actions work: Render redeploys the API by itself; run step 7's build + deploy for the site) |
| Content in the admin                      | Live immediately. Pre-rendered pages (what Google sees) refresh on the next site deploy                                                               |
| A Render env var                          | Save it in Render; the service restarts                                                                                                               |
| `SITE_URL`, Turnstile site key, analytics | Build-time values: redeploy the site                                                                                                                  |

**Roll back:**

- **Site:** Vercel → project → **Deployments** → an older deployment → **Promote to Production**.
- **API:** Render → **Events** → an earlier deploy → **Rollback**.
- **Database:** a code rollback doesn't undo migrations. Use Neon restore if data must go
  back too.

**Rotate secrets:**

- `JWT_SECRET`: Render → Environment → generate a new value. This signs out all admin sessions.
- Service keys: create a new key, update Render, delete the old one.
- Deploy hook: regenerate in Render, then update the GitHub secret.
- Admin password: run `python -m app.create_admin` again.

---

## Troubleshooting

| Symptom                                                               | Likely cause                                                                        |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Site loads but projects don't; `/api/v1/health` on the site gives 404 | `vercel.json` has no `/api` rewrite: the build ran without `API_ORIGIN`             |
| `/api/...` on the site returns 502 or times out once                  | Render free instance waking up; retry, and check the 5-minute monitor               |
| Admin login loops back to the login page                              | You're on the API's own URL, or a different Vercel URL than `SITE_URL`              |
| Browser console: CSP error                                            | `SECURITY_HEADERS` in `scripts/postbuild.mjs` doesn't allow a new third-party origin |
| Contact form: "spam check failed"                                     | Turnstile hostname list doesn't include the site, or site key and secret don't pair |
| Messages saved but no email                                           | Resend not set up yet (step 6), or `EMAIL_FROM` isn't on the verified domain        |
| `vercel deploy` asks to set up a new project                          | Copy `frontend/.vercel` into `dist/` first (step 7), or run `vercel link` again     |
