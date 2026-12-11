# EnvForge — .env Validator, Secret Checker & Example Generator

Validate your `.env` file before it breaks production.

**Live demo:** https://envforge.vercel.app/

## What it does

Paste (or open) a `.env` file and EnvForge instantly:

- **Validates** it — duplicate keys, empty values, invalid names, unquoted spaces/`#`, placeholder values, and weak-looking secrets
- **Catches the public-secret trap** — flags `NEXT_PUBLIC_` / `VITE_` / `REACT_APP_` variables that look like secrets, because those are shipped to every visitor's browser
- **Masks secrets** in the variable table (reveal only when you choose)
- **Compares two environments** (dev vs prod) — keys only in one, different values, identical keys
- **Exports** a safe `.env.example` (secret values stripped), a cleaned `.env`, JSON, Docker `-e` flags, and a GitHub Actions `env:` block wired to `secrets.*`
- Gives a quick **health score** with error/warning counts

## Privacy

100% client-side. Nothing is uploaded, there is no account, and — deliberately — nothing is saved to `localStorage`. Your secrets never leave the tab.

## Tech stack

- Next.js 14 (App Router)
- React 18 + TypeScript
- Tailwind CSS

No backend, no API keys, no paid services.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Build

```bash
npm run build
npm start
```

Built by Dilawar Ayaz as part of a daily build-in-public portfolio series.
