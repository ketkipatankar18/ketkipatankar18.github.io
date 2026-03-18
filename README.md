# Personal Website (GitHub Pages)

This is a fast, static, recruiter-friendly personal site designed to be hosted on GitHub Pages.

## Edit content (no code changes)

- Update [`data/content.json`](data/content.json)
  - **Links**: replace `PLACEHOLDER` URLs with your real URLs
  - **Headshot**: set `site.headshot.src` to your image path (default: `assets/headshot.jpg`)
  - **Resume**: put your PDF at `assets/resume.pdf` (or update the path in `site.contact.resumePdfUrl`)
  - **Project GIFs**: add GIFs at the paths referenced by each project (e.g. `assets/gifs/snapchef.gif`)

## Add assets

Suggested structure:

```
assets/
  headshot.jpg
  resume.pdf
  gifs/
    snapchef.gif
    guidedface.gif
    motion.gif
    segmentation.gif
    lowlight.gif
    movierating.gif
```

If a GIF or headshot is missing, the UI will show a tasteful fallback.

## Run locally

If you have Python:

```bash
python3 -m http.server 5173
```

Then open `http://localhost:5173`.

## Deploy to GitHub Pages

### Option A (recommended): `username.github.io`

1. Create a repo named **`<your-username>.github.io`**
2. Put these files at the repo root (same level as `index.html`)
3. Push to `main`
4. Your site will be live at `https://<your-username>.github.io`

### Option B: Pages from a project repo

1. Create any repo name (e.g. `my-portfolio`)
2. Push this folder to the repo
3. GitHub → **Settings** → **Pages**
4. **Build and deployment**: Deploy from a branch
5. Select `main` and `/ (root)` and save

## Visitor tracking (later)

GitHub Pages is static; real “private stats in-site” needs an external service or a backend.\nWhen you’re ready, we can add a one-line analytics snippet (Google Analytics / Cloudflare Web Analytics / Plausible).

