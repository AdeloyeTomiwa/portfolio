# Deploying the portfolio

A step-by-step checklist to put the site live. Work through it top to bottom; every step ends
with a **Check** so you know it worked before moving on.

| Part | Runs on | Address |
|---|---|---|
| Website (React, pre-rendered) | Vercel | `https://yourdomain.dev` (+ `www.` redirect) |
| API (FastAPI, Docker) | Render | `https://api.yourdomain.dev` |
| Database (PostgreSQL 17) | Neon | private connection string |
| Images and CV | Cloudinary | `res.cloudinary.com/...` |
| Email | Resend | sends from `hello@yourdomain.dev` |
| Spam check | Cloudflare Turnstile | widget on the contact form |
| Deploys, tests, backups | GitHub Actions | `.github/workflows/` |
| Uptime alerts | UptimeRobot | emails you if something is down |

Everything above has a free tier. The only required cost is the domain itself.

> Throughout this guide, replace `yourdomain.dev` with your real domain.
> The site and the API **must** share that domain (`yourdomain.dev` + `api.yourdomain.dev`):
> the admin login cookie only works between them. The admin panel will not work from
> `*.vercel.app` or `*.onrender.com` addresses.

---

## 0. Before you start

You need:

- access to your domain's DNS settings (at your registrar or Cloudflare)
- the code pushed to a GitHub repository you own
- a password manager: you will create about ten secrets

Keep a private note (in the password manager, never in the repo) and fill it in as you go:

```
DOMAIN               yourdomain.dev
NEON_DIRECT_URL      postgresql://...neon.tech/portfolio?sslmode=require
CLOUDINARY_URL       cloudinary://<key>:<secret>@<cloud_name>
RESEND_API_KEY       re_...
TURNSTILE_SITE_KEY   0x4AAA...        (public)
TURNSTILE_SECRET     0x4AAA...        (secret)
RENDER_DEPLOY_HOOK   https://api.render.com/deploy/srv-...?key=...
VERCEL_TOKEN / VERCEL_ORG_ID / VERCEL_PROJECT_ID
ADMIN_EMAIL / ADMIN_PASSWORD
BACKUP_PASSPHRASE    (long random string)
```

Generate random secrets with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

---

## 1. Put your domain in the repo and push to GitHub

1. In `frontend/vercel.json`, replace both `https://api.yourdomain.dev` in the
   `Content-Security-Policy` with your API address (`https://api.<your domain>`).
   The build refuses to deploy if this doesn't match `VITE_API_URL`.
2. Commit, then push to GitHub:

   ```powershell
   git add frontend/vercel.json
   git commit -m "chore: set production domain"
   git remote add origin https://github.com/<you>/<repo>.git   # first time only
   git push -u origin main
   ```

**Check:** the repo's **Actions** tab shows a green **CI** run (backend, frontend, e2e).
Deploy jobs are skipped for now; that's expected until step 9.

---

## 2. Database: Neon

1. Sign up at <https://neon.tech> (GitHub login is fine).
2. **Create project**: name `portfolio`, Postgres **17**, region **AWS Europe Central 1
   (Frankfurt)**. That's the closest region to Lagos, and the same as the API in step 6.
3. Database name: `portfolio`.
4. **Dashboard → Connect**: turn **Connection pooling off** and copy the connection string.
   It looks like `postgresql://user:pass@ep-xxx.eu-central-1.aws.neon.tech/portfolio?sslmode=require`.
   Save it as `NEON_DIRECT_URL`. The app accepts this format as-is.

**Check:** Neon's SQL Editor runs `select 1;`.

---

## 3. Media: Cloudinary

1. Sign up at <https://cloudinary.com> (free plan).
2. **Dashboard → API Keys**: copy the **API environment variable**, which looks like
   `cloudinary://123456:abcDEF@your-cloud`. Save it as `CLOUDINARY_URL`.

Uploads from the admin panel go to the `portfolio` folder. Images get automatic format and
quality, and PDFs (your CV) are stored as raw files.

**Check:** the dashboard shows your cloud name.

---

## 4. Email: Resend

1. Sign up at <https://resend.com>.
2. **Domains → Add domain** → `yourdomain.dev`, region **eu-west-1 (Ireland)**.
3. Add the DNS records Resend shows at your DNS provider. These are usually an MX and a TXT
   (SPF) record on `send.yourdomain.dev`, plus a TXT (DKIM) record on
   `resend._domainkey.yourdomain.dev`. Optionally add the DMARC TXT record it suggests.
4. Click **Verify** (this can take a few minutes to a few hours).
5. **API Keys → Create**: permission **Sending access**, domain `yourdomain.dev`. Save it
   as `RESEND_API_KEY`.

Values used later:

- `EMAIL_FROM` = `Oluwatomiwa Adeloye <hello@yourdomain.dev>`. Any address at the verified
  domain works; you don't need a mailbox for it.
- `CONTACT_TO_EMAIL` = the inbox where you want contact messages, e.g. your Gmail.
  Visitors' messages arrive with **Reply-To** set to them, so you can just hit reply.

**Check:** the domain shows **Verified** in Resend.

---

## 5. Spam protection: Cloudflare Turnstile

1. Sign up at <https://dash.cloudflare.com> (free; your domain does not need to be on Cloudflare).
2. **Turnstile → Add widget**: name `portfolio`, hostnames `yourdomain.dev` and
   `www.yourdomain.dev`, mode **Managed**.
3. Save the **Site Key** as `TURNSTILE_SITE_KEY` (public) and the **Secret Key** as
   `TURNSTILE_SECRET`.

**Check:** the widget appears in the Turnstile list.

---

## 6. API: Render

1. Sign up at <https://render.com> with GitHub, and allow it to read your repository.
2. **New → Blueprint** → pick the repo. Render reads `render.yaml` and proposes the
   `portfolio-api` web service. Fill in the prompted values:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | `NEON_DIRECT_URL` |
   | `FRONTEND_ORIGINS` | `https://yourdomain.dev,https://www.yourdomain.dev` |
   | `PUBLIC_API_URL` | `https://api.yourdomain.dev` |
   | `RESEND_API_KEY` | from step 4 |
   | `CONTACT_TO_EMAIL` | your inbox |
   | `EMAIL_FROM` | `Oluwatomiwa Adeloye <hello@yourdomain.dev>` |
   | `TURNSTILE_SECRET` | from step 5 |
   | `CLOUDINARY_URL` | from step 3 |

   `JWT_SECRET` and `IP_HASH_SECRET` are generated by Render, and `ENVIRONMENT=production`
   comes from the file. You never need to see the secrets.
3. **Apply**. The first deploy builds `backend/Dockerfile`, runs the database migrations, then
   starts the API (3–6 minutes).
4. **Logs**: there must be **no** lines starting with `Production config:`. Each one names a
   missing or wrong setting; fix it under **Environment** (saving redeploys).
5. **Settings → Custom Domains → Add** `api.yourdomain.dev`. At your DNS provider add:

   | Type | Name | Value |
   |---|---|---|
   | CNAME | `api` | `portfolio-api.onrender.com` (the exact value Render shows) |

   If your DNS is on Cloudflare, set this record to **DNS only** (grey cloud).
   Wait until Render shows the certificate as issued.
6. **Settings → Deploy Hook**: copy the URL and save it as `RENDER_DEPLOY_HOOK`. Treat it as a
   password: anyone with it can trigger deploys.

**Check:** <https://api.yourdomain.dev/api/v1/health> returns
`{"status":"ok", ..., "database":"ok"}`.

> **Free-plan note:** the service sleeps after 15 minutes without traffic and takes about a
> minute to wake. The 5-minute uptime check in step 11 keeps it awake, and one always-on
> service fits in Render's free monthly hours. To remove the risk entirely, switch to the
> Starter plan.

---

## 7. Load your content and create the admin account (once)

Run this from your computer, pointed at the production database. The migrations already ran
on Render.

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
$env:DATABASE_URL   = "<NEON_DIRECT_URL>"
$env:CLOUDINARY_URL = "<CLOUDINARY_URL>"     # so a docs/CV.pdf, if present, goes to Cloudinary
python -m app.seed                           # CV content; safe to re-run (skips existing rows)
$env:ADMIN_EMAIL    = "<ADMIN_EMAIL>"
$env:ADMIN_PASSWORD = "<ADMIN_PASSWORD>"     # 12+ characters; use a generated passphrase
python -m app.create_admin
Remove-Item Env:DATABASE_URL, Env:CLOUDINARY_URL, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

Re-running `create_admin` with the same email resets the password and signs out every session.

**Check:**

- <https://api.yourdomain.dev/api/v1/projects> lists your projects
- `create_admin` printed `Created admin ...`

---

## 8. Website: Vercel

1. Sign up at <https://vercel.com> with GitHub.
2. **Add New → Project** → import the repo:
   - **Root Directory:** `frontend`
   - **Framework:** Vite (the build and output settings come from `frontend/vercel.json`)
   - **Environment Variables** (Production):

   | Variable | Value |
   |---|---|
   | `VITE_API_URL` | `https://api.yourdomain.dev` |
   | `VITE_SITE_URL` | `https://yourdomain.dev` |
   | `VITE_TURNSTILE_SITE_KEY` | from step 5 |
   | `VITE_ANALYTICS_DOMAIN` | `yourdomain.dev` (optional, see below) |

3. **Deploy.** This first build runs on Vercel without Chrome, so it isn't pre-rendered.
   That's fine; every deploy from step 9 on is built in GitHub Actions with pre-rendering.
   Pushes don't trigger Vercel builds by themselves (`git.deploymentEnabled: false`), so
   only tested code goes live.
4. **Settings → Domains**: add `yourdomain.dev` and `www.yourdomain.dev`, and choose to
   redirect `www` to the apex domain. At your DNS provider add exactly what Vercel shows,
   typically:

   | Type | Name | Value |
   |---|---|---|
   | A | `@` | `76.76.21.21` |
   | CNAME | `www` | `cname.vercel-dns.com` |

   On Cloudflare DNS, use **DNS only** (grey cloud).
5. Collect the IDs for GitHub:
   - `VERCEL_PROJECT_ID`: Project → **Settings → General → Project ID**
   - `VERCEL_ORG_ID`: **Team Settings → General → Team ID** (or, for a personal account,
     **Account Settings → General → Vercel ID**)
   - `VERCEL_TOKEN`: **Account Settings → Tokens → Create**, scoped to this team, no expiry
     or one year

**Analytics (optional).** Plausible (<https://plausible.io>) is cookie-free, so you need no
cookie banner. It's paid after a 30-day trial.

- Add the site `yourdomain.dev`.
- Create the goals `cv_download`, `hire_me_click` and `contact_submit`.
- Leave `VITE_ANALYTICS_DOMAIN` empty to run without analytics.
- `VITE_ANALYTICS_SRC` points at a self-hosted Plausible if you ever use one.

**Check:** `https://yourdomain.dev` shows your site with a padlock, and the projects load.

---

## 9. Connect GitHub Actions (automatic deploys and backups)

GitHub repo → **Settings**:

1. **Environments → New environment** `production`, then add these **secrets** to it:

   | Secret | Value |
   |---|---|
   | `RENDER_DEPLOY_HOOK_URL` | `RENDER_DEPLOY_HOOK` |
   | `VERCEL_TOKEN` | from step 8 |
   | `VERCEL_ORG_ID` | from step 8 |
   | `VERCEL_PROJECT_ID` | from step 8 |
   | `BACKUP_DATABASE_URL` | `NEON_DIRECT_URL` |
   | `BACKUP_PASSPHRASE` | a new long random string. **If you lose it, the backups can't be opened.** |

   Optionally tick **Required reviewers** (yourself) to approve each production deploy by hand.
2. **Secrets and variables → Actions → Variables → New repository variable**:

   | Variable | Value |
   |---|---|
   | `DEPLOY_ENABLED` | `true` |
   | `API_URL` | `https://api.yourdomain.dev` |
   | `SITE_URL` | `https://yourdomain.dev` |

3. **Actions → CI → Run workflow** on `main`.

The run then goes through these stages:

1. Tests: `backend`, `frontend`, `e2e`.
2. **Deploy API**: triggers Render for this exact commit, then waits until
   `/api/v1/health` reports the commit.
3. **Deploy site**: builds and pre-renders against the live API, uploads to Vercel, and
   checks the live pages.

**Check:** all jobs are green. `https://yourdomain.dev/` → *View page source* shows your
content (pre-rendered), not an empty `<div id="root">`.

---

## 10. Verify production

- [ ] `https://api.yourdomain.dev/api/v1/health`: `"status":"ok"` and the latest commit
- [ ] `https://yourdomain.dev/projects/<a-slug>`: page source contains the case study
- [ ] **Download CV** goes through `https://api.yourdomain.dev/api/v1/cv` (after you upload one)
- [ ] Contact form (from a phone, not logged in): the message arrives in `CONTACT_TO_EMAIL`, the
      visitor gets the auto-reply, and **Admin → Messages** shows it
- [ ] `https://yourdomain.dev/admin`: log in, reload (you stay logged in), log out
- [ ] Browser DevTools → Console on the home page: no CSP or CORS errors
- [ ] `https://www.yourdomain.dev` redirects to `https://yourdomain.dev`
- [ ] <https://securityheaders.com> rates both `yourdomain.dev` and `api.yourdomain.dev` A or better

---

## 11. Uptime monitoring: UptimeRobot

The API has two health endpoints:

| Endpoint | What it checks | Use |
|---|---|---|
| `/api/v1/health/live` | the API process answers (no database query) | frequent checks: Render's health check and the 5-minute monitor |
| `/api/v1/health` | API **and** database (`503` if the DB is down) | hourly monitor, deploy job |

The frequent checks skip the database so Neon can scale to zero between visits, which keeps you
inside the free compute allowance.

1. Sign up at <https://uptimerobot.com> (free).
2. **Add New Monitor** three times:

   | Type | Name | URL | Interval |
   |---|---|---|---|
   | HTTP(s) | API | `https://api.yourdomain.dev/api/v1/health/live` | 5 min |
   | HTTP(s) | API + database | `https://api.yourdomain.dev/api/v1/health` | 60 min |
   | Keyword (exists): `Oluwatomiwa` | Website | `https://yourdomain.dev` | 5 min |

3. **Alert contacts**: your email, plus the UptimeRobot mobile app for push alerts.
4. Optional: **Status pages → New**, add all three monitors, and use it as a public status link.

**Check:** all three monitors are **Up** after five minutes.

---

## 12. Backups

There are three layers, from fastest to most independent:

1. **Neon point-in-time restore.** Neon keeps a change history (the window depends on your
   plan; see **Settings → Storage**). Use **Branches → Restore** to roll the database back to
   a moment before a mistake. This is the quickest fix for "I deleted something in the admin".
2. **Daily encrypted dump (GitHub Actions, `backup.yml`).**
   - **When:** every day at 02:17 UTC.
   - **What:** `pg_dump` of the database, checked with `pg_restore --list`, encrypted with
     AES-256 using `BACKUP_PASSPHRASE`, and kept as a workflow artifact for **30 days**.
   - **Manual run:** **Actions → Backup → Run workflow**.
3. **Your own copy.** Once a month, download the latest backup artifact and keep it somewhere
   outside GitHub and Neon (e.g. an encrypted drive).

**Restore a dump.** You need Docker. Run this into a fresh database: a new Neon branch, or a
local one first to inspect.

```powershell
# 1. Actions > Backup > latest run > Artifacts: download and unzip portfolio-<date>.dump.gpg
# 2. Decrypt and restore (same major version as Neon: 17)
docker run --rm -it -v "${PWD}:/work" -w /work postgres:17-alpine sh -c '
  apk add --no-cache gnupg >/dev/null &&
  gpg --decrypt --output restore.dump portfolio-<date>.dump.gpg &&
  pg_restore --no-owner --no-privileges --clean --if-exists --dbname="<TARGET_DATABASE_URL>" restore.dump &&
  rm restore.dump'
```

`gpg` asks for `BACKUP_PASSPHRASE`. Use the Neon **direct** URL in the `postgresql://` form.

**Practice the restore once a quarter** into a local database (the docker-compose Postgres on
port 5433 works) and check that your projects are there.

What the database backup does **not** include:

- Files on Cloudinary (your photo, CV, project images). Keep the originals on your computer.
- Settings and secrets. Those are in your password manager.

GitHub pauses scheduled workflows in repositories with no activity for 60 days. It emails you
first; click **Enable workflow** to resume.

---

## Redeploying

| You changed | What to do |
|---|---|
| Code | Open a PR → CI runs → merge to `main` → tests, then automatic deploy of API and site |
| Content in the admin panel | Live immediately. Pre-rendered pages (what Google sees) update on the next deploy; after big edits run **Actions → CI → Run workflow** on `main` |
| A Render env var | Save it in Render; the service restarts by itself |
| A Vercel `VITE_*` variable | Baked in at build time: **Actions → CI → Run workflow** on `main` |
| Anything, urgently | Same **Run workflow** button: tests, then both deploys |

**Roll back:**

- **Site:** Vercel → **Deployments** → previous one → **Instant Rollback**.
- **API:** Render → **Events** → previous deploy → **Rollback**.
- **Database:** migrations are not undone by a code rollback. Use Neon restore (step 12) if
  data needs to go back too.

**Rotate secrets** (e.g. after a leak):

- `JWT_SECRET`: Render → Environment → generate a new value. This signs out every admin
  session.
- Resend / Cloudinary / Turnstile keys: create a new key in that service, update Render or
  Vercel, then delete the old key.
- Deploy hook: Render → Settings → regenerate, then update the GitHub secret.
- Admin password: run `python -m app.create_admin` again (step 7).

---

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Browser console: CORS error | `FRONTEND_ORIGINS` must list the exact site origins: `https://`, no trailing slash |
| Browser console: CSP error | `frontend/vercel.json` CSP doesn't match your API or another origin you added |
| Admin login works, then logs out on reload | Site and API aren't on the same domain (step 0 note), or you're on a `*.vercel.app` URL |
| Contact form: "spam check failed" | Turnstile hostnames don't include the domain you're on, or site key and secret don't pair |
| Messages saved but no email | Render logs say why. Usually the Resend domain isn't verified yet, or `EMAIL_FROM` isn't on it |
| "Deploy API" job waits, then fails | Render build failed (check its logs), or `API_URL` is wrong |
| "Deploy site" fails on the CSP check | Step 1 not done: `vercel.json` still says `api.yourdomain.dev` |
| Certificate never issues on Render/Vercel | Cloudflare proxy is on (use DNS only), or a CAA record blocks Let's Encrypt |
| First request after a quiet period takes ~1 min | Render free plan cold start; check the 5-minute monitor is active |
