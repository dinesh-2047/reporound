# RepoRound

**RepoRound** is a browser-based software engineering practice and interview-preparation platform where you debug and repair real multi-file repositories instead of solving isolated algorithm puzzles.

Open a repository in an in-browser IDE powered by Monaco Editor, WebContainers, and xterm.js, reproduce the failing behavior, fix the code across files, run public and custom test suites, inspect your patch, and submit a weighted evaluation.

---

## Screenshots

### Landing & Challenge Index

![RepoRound landing page](public/screenshots/landing.png)

### Interactive Browser Demo

![Interactive shopping cart demo](public/screenshots/demo.png)

### Practice Library (Dark Mode)

![Challenges catalog in dark mode](public/screenshots/challenges.png)

### Challenge Brief, Examples & Sign-In Gate

![Challenge detail view with examples and acceptance criteria](public/screenshots/challenge-detail.png)

---

## What, Why, and For Whom

### What is RepoRound?

RepoRound gives you curated, realistic starter repositories—complete with specs, example inputs/outputs, acceptance criteria, failing tests, and optional AI guidance—running directly in your browser. You can practice at your own pace in **Practice mode** or simulate a real round with a countdown timer and three reviewed hints in **Interview mode**.

### Why does it exist?

Traditional coding platforms focus heavily on greenfield algorithm puzzles in a single blank file. Day-to-day engineering work—and modern practical interviews—look very different:

- Navigating an unfamiliar multi-file codebase and understanding existing contracts
- Reproducing bugs from issue reports and failing checks
- Fixing edge cases without introducing regressions
- Writing custom test cases, reviewing diffs, and verifying behavior before shipping

RepoRound bridges that gap by letting you practice real repository debugging locally or in the browser with zero backend code execution risk.

### Who is it for?

- **Interview candidates** preparing for practical debugging, pair-programming, or take-home repository assessments.
- **Developers & students** building confidence in JavaScript, TypeScript, React, Node.js, and Express debugging.
- **Educators & engineering mentors** looking for a self-hostable practice environment with an admin challenge editor and JSON/GitHub repository import.

---

## Key Features

- **In-browser IDE**: Monaco Editor with multi-file explorer, source-control diff viewer, patch/ZIP export, and an interactive terminal (`xterm.js` + StackBlitz WebContainers, plus an offline sandboxed worker fallback for JS exercises).
- **Practice & Interview modes**: Untimed practice with full AI mentor chat, or timed interview rounds with a hard deadline and a three-hint cap.
- **Weighted grading & custom tests**: Scores across functional behavior (60), edge cases (15), code quality / browser ESLint checks (10), regression (10), and maintainability (5), plus editable `test-cases.json` for custom experiments.
- **Opt-in session replay**: Optional 30-day timeline of file edits, opens, command names, and hint usage.
- **Public browsing + OAuth-protected solving**: Anyone can browse challenges, inspect specs/examples, view the leaderboard and docs, bookmark exercises, and run the inline landing demo. Signing in with **GitHub or Google OAuth** is required to open a workspace, solve challenges, save progress, and manage a profile (guest profiles and guest solving are disabled).

---

## Included Repositories

| Challenge | Time | Starter | Reference | Main task |
| --- | ---: | ---: | ---: | --- |
| Shipping Rate Bug | 20 min | 8/16 | 16/16 | Fix shipping charges at weight boundaries |
| Broken Shopping Cart | 30 min | 5/14 | 14/14 | Quantities, discounts and rounding |
| Movie Release Alerts | 35 min | 8/15 | 15/15 | Deduplicate deliveries and isolate unread counts |
| Missing Ticket Comments | 40 min | 5/17 | 17/17 | Persist replies and scope edits to the right ticket |
| Express Order Management API | 45 min | 4/13 | 13/13 | Validation, HTTP status codes and retries |
| React Infinite Product Search | 50 min | 5/13 | 13/13 | Stale responses, debounce and pagination |
| Recurring Wallet Payments | 55 min | 10/17 | 17/17 | Catch up scheduled debits in order and retry unpaid bills |
| Inventory Reservation System | 60 min | 6/13 | 13/13 | Atomic reservations and expiry |
| Mini Job Queue | 75 min | 6/14 | 14/14 | Bounded concurrency, priority and retries |

The React exercise uses a TypeScript view with a JavaScript controller; its checks target the controller. Development reference solutions live in `challenges/<slug>/reference`, while the workspace and mentor only receive the starter files and public test definitions.

---

## Amazon OA practice

Search for **Amazon** on the homepage or choose **Amazon OA practice** in the challenge library’s Category filter. Each exercise includes a broken JavaScript service, a Node.js preview server, three worked examples, editable test cases and a reference repair.

These are original practice exercises. Public reports informed the topics. The code, rules, test data and timing are RepoRound’s own. Amazon has not supplied or endorsed this material.

- **Movie Release Alerts** draws on reports of [movie notification bugs](https://www.reddit.com/r/amazonsdeprep/comments/1yfz0zn/amazon_oa/) and [incorrect unread counts](https://cowinx.com/interviews/amazon-sde-oa-ai-repository-task).
- **Missing Ticket Comments** follows [community descriptions of an issue tracker losing comments](https://www.reddit.com/r/leetcode/comments/1xt70p6/does_concurrency_control_and_thread_safety_ever/).
- **Recurring Wallet Payments** takes its theme from [a candidate’s report of payment scheduling bugs](https://www.reddit.com/r/FAANGrecruiting/comments/1xs2hkl/amazon_ai_assisted_oa/).

## Start on your laptop

Use **Node.js 24 LTS** (or `>= 22.13`) with npm and a recent desktop Chrome or Edge browser.

```sh
node --version
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). On Windows, run `npm.cmd` if PowerShell blocks npm scripts. The initial installation downloads packages and copies Monaco assets into `public/vs`.

Without MongoDB configured, the single-process file adapter stores records locally in `.data/store`. The built-in challenges load automatically, and you can optionally run `npm run seed` to materialize their first versions.

---

## Configuration (`.env.local`)

Copy `.env.example` to `.env.local` and restart the server after changes. **Never commit `.env` or `.env.local`.**

### GitHub and Google OAuth (Required for solving & profiles)

Set `NEXTAUTH_URL` to your site origin and generate a unique `NEXTAUTH_SECRET`:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Enable GitHub and/or Google with client credentials and register the matching callback URL in your OAuth provider settings:

| Provider | Settings | Local callback |
| --- | --- | --- |
| GitHub | `GITHUB_ID`, `GITHUB_SECRET` | `http://localhost:3000/api/auth/callback/github` |
| Google | `GOOGLE_ID`, `GOOGLE_SECRET` | `http://localhost:3000/api/auth/callback/google` |

Use your deployed HTTPS origin for production callbacks. Signed-in profiles default to private and can opt into the public leaderboard.

### MongoDB (Optional, recommended for deployment)

Set `MONGODB_URI` to a MongoDB connection string including a database name (for example `mongodb://127.0.0.1:27017/reporound` locally or a MongoDB Atlas URI). Run `npm run seed` to create records and indexes while preserving existing versioned challenges.

### Admin access

Sign in with OAuth, open **Profile**, copy your exact provider-prefixed user ID, and add it to the comma-separated `ADMIN_IDS` environment variable (or run `npm run seed -- YOUR_PROFILE_ID` when using the local file store). Restart the app and open `/admin` to author, import, validate, and publish challenges.

### AI assistant (Optional)

- **Default** — Authored hints and guided prompts work without an external model.
- **Local model (Ollama)** — Pull a model such as `ollama pull qwen2.5-coder:1.5b` and set `OLLAMA_MODEL=qwen2.5-coder:1.5b` (calls loopback port `11434`).
- **Cloudflare Workers AI** — Set `CF_ACCOUNT_ID`, a scoped `CF_AI_TOKEN`, and `CF_AI_MODEL` (takes precedence over Ollama; falls back to authored hints on errors).

Practice mode accepts general questions, explanations, and code fixes. Timed interview mode always uses authored hints capped at 3 per attempt.

---

## Five-minute workflow

1. Browse the **Challenges** library or test the inline **Try demo** widget on the homepage.
2. **Sign in** with GitHub or Google, open **Broken Shopping Cart**, and click **Start practice** (optionally enable 30-day replay).
3. Click **Run tests**—the starter passes 5 of 14 checks. Inspect the failing example and test output.
4. Fix the quantity update in `src/cart.js`, wait for **Saved**, and rerun tests.
5. Inspect the diff or export a patch/ZIP under **Changes**, or run `npm test` and **Run** in the WebContainer terminal.
6. Click **Submit → Confirm submission** to inspect your weighted score, diff stats, and replay timeline.

---

## Commands and verification

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local Next.js development server (Webpack) |
| `npm run check` | TypeScript (`tsc --noEmit`), ESLint, and Vitest |
| `npm test -- --reporter=verbose` | Run unit tests and show starter vs. reference pass counts |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run seed` | Load built-in challenge versions and indexes |
| `npm run export:starters` | Export standalone starter projects to `.data/starters` |
| `npm run format` | Format application, test, and script sources with Prettier |

---

## Deploy to Vercel

1. Push your repository to GitHub (`.env*` is ignored while `.env.example` is preserved; set `PROJECT_GITHUB_URL` to your repository URL).
2. Import the repository into Vercel with **Next.js**, **Node.js 24**, `npm ci` install command, and `npm run build`.
3. Configure `MONGODB_URI`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, and OAuth provider credentials (`GITHUB_ID`/`GITHUB_SECRET` and/or `GOOGLE_ID`/`GOOGLE_SECRET`), then run `npm run seed` against your database.
4. Deploy over HTTPS and verify `/workspace/[id]` serves cross-origin isolation headers for WebContainers.

---

## Troubleshooting

- **Terminal stuck connecting** — Open the workspace in desktop Chrome or Edge on `localhost` or HTTPS and allow third-party storage/service workers for StackBlitz WebContainers. See [WebContainer troubleshooting](https://webcontainers.io/guides/troubleshooting).
- **Monaco fails to load** — Run `node scripts/assets.mjs`, restart Next.js, and hard refresh.
- **Interview expiry** — Open tabs submit automatically at the deadline; closed tabs finalize on the next API/dashboard load using the last saved results.
- **Practice scope** — Client checks and read-only paths run in the user's browser and are inspectable; use RepoRound for practice rather than high-stakes proctored grading.
