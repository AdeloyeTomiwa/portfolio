# Launch checklist

Do these once the site is deployed (docs/DEPLOY.md, steps 1–12), before sharing the link.
Tick each box as you go.

## Content

- [ ] **Real photo uploaded.** Admin → Profile → Photo: a square, well-lit headshot, at least
      640×640 px. It is served resized and in modern formats automatically.
- [ ] **CV uploaded.** Admin → Profile → CV (PDF, under 5 MB). Then click **Download CV** on
      the live site: the PDF opens, and Admin → Dashboard shows the download counted.
- [ ] Profile text, headline, location and "open to" line are current.
- [ ] Every project has a cover image, a summary, its tech stack and a case study. Each
      **Live** and **Code** link opens the right page.
- [ ] Experience matches the CV (Crestbeam, Mobile Developer, Aug 2025–present).
- [ ] Stats numbers are accurate.
- [ ] Spelling pass on every section (read it out loud once).

## Links

- [ ] Header and footer links jump to the right sections, on desktop and on a phone.
- [ ] GitHub and LinkedIn links (Socials section and footer) open your profiles.
- [ ] Email link: the address appears when scrolled into view and opens your mail app.
- [ ] Each project page opens from its card, and **Back to projects** returns to the list.
- [ ] A made-up address (e.g. `/nope`) shows the 404 page with a way home.
- [ ] Automated check: <https://www.drlinkcheck.com> (or the W3C Link Checker) reports no
      broken links.

## Contact form

- [ ] From a phone on mobile data, not logged in: send a real message.
- [ ] It arrives in your inbox (`CONTACT_TO_EMAIL`). **Reply** goes to the sender's address.
- [ ] The sender gets the automatic "thanks" email.
- [ ] Admin → Messages shows it; mark it read and archive it.
- [ ] Not in spam. If it is, finish Resend's DMARC record (DEPLOY.md step 4) and mark it
      "not spam".

## Quality

- [ ] **Lighthouse 90+** in all four categories for `/` and one project page. Use
      <https://pagespeed.web.dev>, **Mobile**, run twice (the first visit may hit a cold start).
- [ ] <https://securityheaders.com>: A or better for the site and the API.
- [ ] Dark mode, on a phone and on desktop: everything readable.
- [ ] Keyboard only: Tab through the home page and send the contact form.
- [ ] Link previews: paste the site URL into
      <https://www.linkedin.com/post-inspector/> and <https://www.opengraph.xyz>. Title,
      description and image look right. Re-inspect on LinkedIn if you changed them.

## Operations

- [ ] UptimeRobot: all three monitors **Up** and alerts reach your email or phone.
- [ ] **Actions → Backup** has run at least once (run it by hand) and produced an artifact.
- [ ] `BACKUP_PASSPHRASE`, admin password and all service keys are in your password manager.
- [ ] Analytics (if enabled): your own visit shows in Plausible, and the goals are created.

## Search engines

- [ ] **Google Search Console** (<https://search.google.com/search-console>):
  1. **Add property → Domain** → `yourdomain.dev`.
  2. Verify with the **TXT record** it gives you at your DNS provider.
  3. **Sitemaps** → submit `https://yourdomain.dev/sitemap.xml` and wait for status
     **Success**.
  4. **URL inspection** → `https://yourdomain.dev/` → **Request indexing**.
- [ ] **Bing Webmaster Tools** (<https://www.bing.com/webmasters>): **Import from Google
      Search Console**. This also covers DuckDuckGo and Yahoo.
- [ ] In a week, search `site:yourdomain.dev`: the home page and project pages are listed.

## Tell people

- [ ] **LinkedIn**:
  - **Contact info → Website**: add the URL, type "Portfolio".
  - Add it to **Featured** as a link.
  - Put it in your headline or About section.
  - Write a short launch post.
- [ ] **GitHub**:
  - Profile → **Edit profile → Website**.
  - Link it from your profile README (`<username>/<username>` repo).
  - Pin the portfolio repository.
- [ ] **CV**: put the URL in the header next to your email and phone, export a new PDF, and
      upload it in Admin → Profile → CV so the site serves the new version.
- [ ] Email signature and any job-board profiles (Indeed, Wellfound, etc.).
