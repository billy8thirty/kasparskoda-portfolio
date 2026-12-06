# Sourcecode of my personal portfolio

this project uses:
* Next.js
* TailwindCSS
* WebTUI
* Nerdfonts
* Lucide

Brand icons are sourced from simple-icons

## Docker installation

Every push to `main` builds the image and pushes it to the GitHub Container Registry as
`ghcr.io/billy8thirty/kasparskoda-portfolio:latest` (and `:sha-<short-sha>`). The package is private.
Pushes to `Rework` are published as `:rework` for testing.

To let Portainer pull it, add a registry once under **Registries → Add registry → Custom registry**:
- Registry URL: `ghcr.io`
- Authentication: on, username = your GitHub username, password = a personal access token (classic)
  with only the `read:packages` scope

Portainer then uses those credentials automatically when the stack pulls the image.

Create a Stack in Portainer and paste the following code:

```yaml
services:
  kasparskoda-portfolio:
    image: ghcr.io/billy8thirty/kasparskoda-portfolio:latest
    container_name: kasparskoda-portfolio
    ports:
      - "4001:3000"
    restart: unless-stopped
    environment:
      ADMIN_PASSWORD: PASSWORD
      TZ: Europe/Berlin
      # COOKIE_SECURE: "false"   # only if served over plain http without an HTTPS proxy
    volumes:
      - content:/app/content

volumes:
  content:
```

All CMS content (posts, uploads, about, socials) lives in the `content` volume,
so it survives image updates. To update: re-deploy the stack with "Re-pull image".

## Image optimization

Uploaded photos (jpg, png, webp, avif) get resized webp copies next to the original:
`_sm/` (max 1000 px) and `_lg/` (max 2000 px). They are generated in the background after
each upload, and on server start for any image that is still missing them (logged as `[images]`).
Pages use them via `srcset`, so visitors only download the size they need; originals stay untouched.

Media is served with `Cache-Control: public, max-age=2592000` (30 days), so Cloudflare caches it.
404s and originals served while their variant is still being generated are `no-store`.
If you ever replace a file under the same name, purge it in Cloudflare (Caching → Purge Cache).
