# RegexForge — Static Deployment Guide (Vercel & GitHub)

RegexForge is a pure client-side Vite + React static application with zero backend dependencies, zero database connections, and zero required environment variables.

---

## 1. Vercel Configuration

| Setting | Value |
| :--- | :--- |
| **Framework Preset** | `Vite` |
| **Root Directory** | `./` |
| **Install Command** | `npm ci` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Node.js Version** | `20.x` or `22.x` / `24.x` |
| **Environment Variables** | None required |

### Web Worker Bundling Verification
RegexForge instantiates its dedicated worker using the Vite-standard module URL pattern:

```js
new Worker(new URL('./regex.worker.js', import.meta.url), { type: 'module' });
```

During `npm run build`, Vite automatically compiles and hashes the worker into an isolated static asset under `dist/assets/regex.worker-*.js`, ensuring out-of-the-box compatibility with Vercel's static CDN without custom headers or serverless functions.

---

## 2. Pre-Deployment Verification Checklist

Run all verification scripts locally before publishing:

```powershell
# 1. Clean install from lockfile
npm ci

# 2. Run Vitest unit & component tests
npm test

# 3. Build static production assets into dist/
npm run build

# 4. Run Playwright end-to-end browser verification against the production build
npm run test:e2e
```

---

## 3. Repository Hygiene (GitHub Readiness)

Suggested repository name: `regexforge-interactive-regex-tester`

Ensure `.gitignore` excludes generated artifacts prior to initializing Git:
- Excluded: `node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `*.log`, `.env*`
- Included: `src/`, `e2e/`, `public/`, `docs/approved-ui-reference.png`, `package.json`, `package-lock.json`, `vite.config.js`, `playwright.config.js`, `index.html`, and markdown documentation (`README.md`, `DESIGN.md`, `TESTING.md`, `ROADMAP.md`, `DEPLOYMENT.md`).
