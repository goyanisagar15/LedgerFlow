# LedgerFlow CSV

Client-side accounting CSV converter that groups raw invoice exports by **Invoice Number**, **HSN**, and **GST Rate** and exports a clean 11-column GST-ready CSV. All file processing happens locally in the browser.

## Local Development

```bash
npm install
npm run dev
```

## Checks & Production Build

```bash
npm run lint
npm test
npm run build
npm run preview
```

## Deploy to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source** to **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` runs on every push to `main`, executes type-checks and unit tests, builds `./dist`, and publishes the site.

## Custom Subdomain (`ledgerflow.goyanitech.com`)

`public/CNAME` is pre-configured for `ledgerflow.goyanitech.com`.

1. In your DNS provider for `goyanitech.com`, add a `CNAME` record:
   - **Type**: `CNAME`
   - **Name / Host**: `ledgerflow`
   - **Value / Target**: `<your-github-username>.github.io`
2. In GitHub **Settings → Pages → Custom domain**, verify `ledgerflow.goyanitech.com` is saved.
3. Once DNS propagates, enable **Enforce HTTPS**.

> **Sample data:** The built-in **Load Sample CSV** button uses fictional demo data in `public/sample_invoices.csv`.
