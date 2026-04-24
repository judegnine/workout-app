# Workout App — Deploy to iPhone

## What you have
- `src/App.jsx` — the full app (copy fitness-app.jsx here)
- `src/main.jsx` — React entry point
- `index.html` — PWA shell with iOS meta tags
- `sw.js` — service worker for offline support
- `vite.config.js` + `package.json` — build config

---

## Deploy in ~10 minutes

### 1. Set up the project locally (or use StackBlitz)

**Option A — StackBlitz (no install needed):**
1. Go to https://stackblitz.com/fork/react-vite
2. Delete the default files in `src/`
3. Paste `fitness-app.jsx` contents into `src/App.jsx`
4. Replace `src/main.jsx` with the provided `main.jsx`
5. Replace `index.html` with the provided `index.html`
6. Add `sw.js` to the root (not inside `src/`)
7. StackBlitz auto-installs — click the preview link to verify it works

**Option B — Local:**
```bash
mkdir workout-app && cd workout-app
npm create vite@latest . -- --template react
# Replace src/App.jsx, src/main.jsx, index.html with provided files
# Add sw.js to project root (move to public/ folder)
npm install
npm run dev   # verify locally at localhost:5173
```

### 2. Move sw.js into the public/ folder
Vite serves files from `public/` at the root URL, which is required for service workers.
```
workout-app/
  public/
    sw.js        ← move it here
  src/
    App.jsx
    main.jsx
  index.html
  vite.config.js
  package.json
```

### 3. Deploy to Vercel (free)
1. Push to a GitHub repo (StackBlitz has a "Connect to GitHub" button)
2. Go to https://vercel.com → New Project → Import your repo
3. Vercel auto-detects Vite — just click **Deploy**
4. You get a URL like `https://workout-yourname.vercel.app`

### 4. Add to iPhone Home Screen
1. Open **Safari** on your iPhone (must be Safari)
2. Go to your Vercel URL
3. Tap the **Share** button (box with arrow, bottom of screen)
4. Tap **"Add to Home Screen"**
5. Name it `Workout` → tap **Add**

It now launches full-screen with no browser chrome, just like a native app.

---

## Backup your data
Inside the app → tap your avatar → **Profile** → scroll to **DATA BACKUP**
- **Export** — downloads a `.json` file. Save it to iCloud Drive or email it to yourself.
- **Restore** — pick a previously exported `.json` to load all your data back.

Do this before clearing Safari data or switching phones.

---

## Notes
- All data lives in Safari's localStorage on your iPhone
- The service worker caches the app so it loads offline after first visit
- Clearing Safari website data will wipe your workout history — export first!
- The app works for multiple users via the profile switcher
