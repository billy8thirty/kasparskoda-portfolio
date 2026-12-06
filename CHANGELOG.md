# Changelog

## v1.1.0

### Desktop
- About Me is a window of its own (text and portrait, no socials), opened from the desktop
  icon, the launcher, the header link and the terminal's `about`.
- After the boot log the terminal closes and About Me opens (about 1 s after the last line,
  at once when skipped). Repeat visits in a session and reduced motion start with About Me;
  nothing switches if the visitor already opened another window.
- The page window shows Photography and the admin; "/" is the empty desktop, and `/links`
  opens the links window.
- Terminal: hidden `sudo admin` opens the admin dashboard (still password protected).

### Phones
- No windows: the frame keeps its kasparskoda.me title, window buttons are gone.
- Home page: About Me without the portrait, then buttons to the links and the photos.
- New `/links` page with all social channels.

## v1.0.0 — Rework

Compared to `main` (admin CMS, single-page TUI layout), this release reworks hosting, images,
the look and the whole desktop experience.

### Hosting & deployment
- Docker image (Next.js standalone, non-root) built by GitHub Actions and pushed to the GitHub
  Container Registry as a private package: `:latest` from `main`, `:rework` from this branch,
  `:1.0.0` / `:1.0` from version tags, `:sha-…` for every build.
- `docker-compose.yml` and README instructions for a Portainer stack, with all CMS content in a
  named volume (`/app/content`) so it survives image updates.
- Pages always render from the content volume (no stale build-time prerenders).
- `COOKIE_SECURE=false` opt-out for admin login over plain http; failed admin logins are logged
  with the visitor IP from Cloudflare (`CF-Connecting-IP`).
- Admin pages are `noindex`.

### Images & performance
- Uploaded photos get resized WebP copies (`_sm` 1000 px, `_lg` 2000 px) generated in a
  background queue with sharp; missing ones are generated on server start.
- Pages use `srcset`/`sizes`, width/height (no layout shift), lazy loading and high priority
  for the first image.
- Media is cached for 30 days (browser and Cloudflare); 404s and not-yet-optimized originals
  are `no-store`.
- Social icons are inlined on the server (no pop-in); uploaded SVGs are sanitized.

### Look & layout
- Geist Mono everywhere, Everforest dark theme, dark scrollbars and browser UI
  (`color-scheme`), `100dvh` layout.
- Fixed breakpoints instead of fluid widths; sidebar 34/42/52ch.
- New logo (SVG, drawn in the border colour on transparent) in the header, portrait in About Me;
  both can be changed in the admin. Larger About text.
- Header navigation "About Me · Photography" with the current page marked.
- Photo lightbox (native `<dialog>`, arrow keys, Esc, click outside).
- Mail: `[copy]` button next to the address; `mailto:` links no longer open an empty tab.
- New socials: Discord, Signal, Steam. New About text.
- Proper page metadata: description from the About text, Open Graph preview with the
  portrait (posts use their first photo), manifest name and colours.

### Desktop (from 640 px wide; phones keep the full-screen window)
- The site is a small Linux-style desktop: dotted Everforest wallpaper, desktop icons
  (About Me, Photography, Links, Terminal) and a KDE Plasma style bottom panel with launcher,
  task entries and a clock with a calendar popup.
- Windows with Breeze-style title bars (minimize / maximize / close): draggable, focus on
  click, minimize to the task bar; Links is a window of its own.
- A terminal window opens first, with a boot log (animated once per session, skippable,
  off with reduced motion) and a small fake shell as `root`: `help`, `about`, `photography`,
  `ls`, `open <post>`, `links`, `contact`, `whoami`, `neofetch` (logo as ASCII art), `date`,
  `echo`, `history`, `clear`, `exit`, with tab completion and history.
- Closing the terminal goes back to the site the visitor came from, if any.
- Phones: minimize shows a link-in-bio view of the socials.

### Removed
- The Projects section (public pages and admin).

### Upgrade notes
- Content lives in the server's volume, which is only seeded from the image once. New
  defaults (About text, socials Discord/Signal/Steam) only show if nothing was saved in the
  admin yet; otherwise add them in the admin.
- Optional env var `SITE_URL` (default `https://kasparskoda.me`) for absolute share links.
