# Portfolio Command Center

Your personal AI-powered investment command center. Built for the VG AI portfolio framework.

---

## What's Inside

| Tab | What it does |
|---|---|
| Portfolio | 19 positions, DCA trackers, live prices, options panels, watchlist |
| Supply Chain | AI ecosystem mapper (SupplyChain IQ) with Jensen Huang wave framework |
| CPU Research | 26-name interactive research table from the CPU/Server phase playbook |
| Catalysts | Interactive Q2–Q4 2026 catalyst calendar |
| Stress Test | 5 named scenario stress tests from your documented macro risk flags |

---

## Deployment (one-time, ~10 minutes)

### Step 1 — GitHub

1. Go to **github.com** and create a free account
2. Click **New repository** — name it `portfolio-command-center`
3. Leave it **Public** (required for free Vercel deployment)
4. Click **Create repository**
5. On the next screen, click **uploading an existing file**
6. Drag ALL the files from this folder into the upload area
7. Click **Commit changes**

### Step 2 — Vercel

1. Go to **vercel.com** and sign up (use your GitHub account to connect)
2. Click **Add New Project**
3. Select your `portfolio-command-center` repository
4. Framework preset will auto-detect as **Vite** — leave all settings as default
5. Click **Deploy**
6. In about 60 seconds you get a live URL like `portfolio-command-center.vercel.app`

### Step 3 — First-time Setup in the App

1. Open your Vercel URL
2. Click the **⚙** gear icon (top right)
3. Paste your **Anthropic API key** (from console.anthropic.com → API Keys, starts with `sk-ant-`)
4. Paste your **Alpha Vantage API key** (from alphavantage.co, free or paid)
5. Click **Save & Close**
6. Done. All tabs are now live.

---

## Future Updates

When I build you a new version:

1. Download the new files
2. Go to your GitHub repository
3. Click the file you want to update → click the pencil icon → paste new content → commit
4. Or drag and drop entirely new files
5. Vercel redeploys automatically within 60 seconds

---

## Important Notes

- Your API keys are stored in your browser only. They never leave your device.
- Earnings dates are **estimated** from historical cadence. Always verify on each company's IR page before sizing trades.
- All portfolio edits, tranche toggles, and notes save to your browser's local storage. Clearing browser data resets to the baseline 19 positions.
- This is research only — not investment advice.

---

## Ongoing Costs

| Service | Cost |
|---|---|
| GitHub | Free |
| Vercel | Free (personal use) |
| Anthropic API | You are already paying — only Supply Chain tab calls it |
| Alpha Vantage | You have a paid key |
