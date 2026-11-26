# Verdict: AI Shopping Verification

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Firebase](https://img.shields.io/badge/Firebase-v13-yellow.svg)](https://firebase.google.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC.svg)](https://tailwindcss.com/)

> **Don't just shop. Get the verdict.**  
> Verdict is a full-stack, AI-powered shopping verification web application that helps shoppers verify whether a product is genuinely worth buying before spending money. By combining on-device privacy (Gemini Nano) with real-time cloud search grounding (Gemini 3.8 Flash), Verdict audits real specifications, aggregates community sentiment, detects recurring product defects, and renders authoritative **Buy**, **Maybe**, or **Skip** verdicts.

---

## Key Features

- **Hybrid Inference Architecture**: True 2-step hybrid chaining — Step 1 conducts real-time live product research with Google Search Grounding in the cloud, while Step 2 audits claims, extracts specifications, and summarizes sentiment on-device (via Gemini Nano) or in cloud fallback.
- **Multimodal Visual Search**: Upload reference images, screenshots, or paste product URLs. Verdict parses key visual attributes, colors, materials, and styles to identify real matching products across verified stores.
- **Authoritative Verdicts & Trust Scores**: Each audited product receives an unmistakable verdict (**Buy** / **Maybe** / **Skip**), an objective Trust Score (0–100), claim breakdown, seller verification, and verified pricing.
- **Curated Multi-Store Grounding**: Seamlessly extracts and audits real product listings from major global and regional retailers (including Amazon, Flipkart, Myntra, Mia by Tanishq, CaratLane, BlueStone, Mejuri, Quince, Nike, Best Buy, Sephora, Plum, Ikea, and Etsy).
- **Interactive Side-by-Side Comparison**: Compare up to 4 products simultaneously with dynamic image failure fallbacks, multi-currency support (INR `₹` and USD `$`), key specifications, and side-by-side claim audits.
- **Custom Markdown & Streaming UX**: Custom high-performance markdown engine (`MarkdownContent`) rendering headings, code blocks, lists, blockquotes, and external retailer links cleanly without raw formatting artifacts during streaming.
- **Real-Time Trending Showcase**: Discover verified, high-sentiment trending products curated and aggregated by scheduled Cloud Functions with live price tracking.
- **Shopping Boards & Board Q&A**: Save verdicts to customizable boards, ask natural-language questions across saved items (`runBoardQA`), and track price drops over time.
- **Resilient Offline & Sync Engine**: Deduplicates and reconciles optimistic local storage chats with Cloud Firestore real-time streams seamlessly without UI flicker or duplicate cards.

---

## Architecture Overview

```mermaid
graph TD
    subgraph Clients["User Surfaces"]
      Web["Web App (React 19 + Vite + Tailwind v4 + Lenis + Framer Motion)"]
    end

    subgraph Core["Shared Core (@verdict/core & @verdict/ui)"]
      Router["routing.ts (Hybrid Inference Router)"]
      Client["client.ts (Firebase AI Logic SDK)"]
      Tasks["tasks.ts (Core AI Tasks & Grounding Extraction)"]
      Markdown["MarkdownContent.tsx (Rich Streaming Markdown Engine)"]
      Cards["VerdictCard & ComparisonModal (Interactive UI)"]
      Store["Firestore Data Access & Chat Services"]
    end

    subgraph FirebaseAI["Firebase AI Logic Hybrid Inference"]
      Nano["Chrome Gemini Nano (On-Device via W3C Prompt API)"]
      Flash["Gemini 3.8 Flash (Cloud Developer API Free Tier)"]
      Search["Google Search Grounding (Live Retailer Listings & Specs)"]
    end

    subgraph Backend["Firebase Services"]
      Firestore[("Cloud Firestore + Vector Embeddings")]
      AppCheck["Firebase App Check (ReCaptchaV3 / Debug Token)"]
      Auth["Firebase Authentication (Google OAuth)"]
      RemoteConfig["Firebase Remote Config (Dynamic Thresholds & Routing)"]
      Functions["Cloud Functions v2 (Trending Aggregation, Reddit Search, Watchlist)"]
    end

    Web --> Router
    Router --> Client
    Client --> Nano
    Client --> Flash
    Flash --> Search
    Web --> Markdown
    Web --> Cards
    Web --> Store
    Store --> Firestore
    Store --> Auth
    Store --> AppCheck
    Store --> RemoteConfig
    Functions --> Firestore
```

---

## Project Structure

```text
verdict/
├── src/                         # Full-stack React 19 web application (Vite, Tailwind v4, Lenis)
│   ├── pages/                   # Landing, Chat, New Chat, Boards, Trending, Settings
│   ├── contexts/                # Auth and Application State
│   └── components/fancy/        # Fluid animations and motion primitives
├── packages/
│   ├── core/                    # Shared core business logic
│   │   ├── src/ai/              # Firebase AI client, hybrid routing, and task pipelines
│   │   └── src/firebase/        # Firestore, Auth, App Check, Remote Config, and sync services
│   └── ui/                      # Shared design system components & Unit Tests
│       ├── src/components/      # VerdictCard, ComparisonModal, MarkdownContent, AssistantMessage
│       └── src/ui.test.ts       # Comprehensive unit test suite
├── functions/                   # Cloud Functions v2 (TypeScript)
│   └── src/                     # aggregateTrending, redditSearch, watchlist notifications
├── public/                      # Static web assets
├── firebase.json                # Firebase Hosting (dist/), Firestore, Rules, and Functions
└── vite.config.mjs              # Root Vite configuration with workspace package aliases
```

---

## Exact File Paths Calling Firebase AI Logic Hybrid Inference

Every AI call in Verdict imports from `firebase/ai` (`getAI`, `getGenerativeModel`, `GoogleAIBackend`, `InferenceMode`, `Schema`):

1. **`packages/core/src/ai/client.ts`**:
   - Initialized via `getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true })`.
   - `createModel(mode, options)` sets `mode` using `InferenceMode.PREFER_ON_DEVICE`, `InferenceMode.ONLY_ON_DEVICE`, `InferenceMode.PREFER_IN_CLOUD`, and `InferenceMode.ONLY_IN_CLOUD`.
   - `getInferenceSource(response)` reads native `response.inferenceSource` (`"ON_DEVICE"` | `"IN_CLOUD"`) directly from the SDK.
2. **`packages/core/src/ai/routing.ts`**:
   - Dynamic, Remote-Config-driven routing policy (`resolveInferenceMode`).
   - Maps tasks to on-device (`parseRequest`, `claimCheck`, `summarizeReviews`, `trustScore`, `boardQA`) and cloud (`discoverProducts` with Google Search grounding).
   - Honors user overrides (`Auto`, `On-device only`, `Cloud only`).
3. **`packages/core/src/ai/tasks.ts`**:
   - `parseRequest`: Converts user prompt/image into structured requirement chips (`PREFER_ON_DEVICE`).
   - `discoverProducts`: True Hybrid Chaining: Step 1 grounded search in cloud (`ONLY_IN_CLOUD` + `tools: [{ googleSearch: {} }]`), Step 2 structured extraction (`PREFER_ON_DEVICE`).
   - `claimCheck`: Audits product specifications against requirements (`PREFER_ON_DEVICE`).
   - `summarizeReviews`: Aggregates pros, cons, and community complaints (`PREFER_ON_DEVICE`).
   - `rankAndVerdict`: Adjudicates Buy / Maybe / Skip verdicts grouped by seller (`PREFER_ON_DEVICE`).
   - `streamGeneralAssistantResponse`: Streaming conversational shopping assistant with abort support.
4. **`packages/core/src/firebase/boardService.ts`**:
   - `runBoardQA`: Comparative Q&A on saved items (`PREFER_ON_DEVICE` for boards $\le$ 10 items, `ONLY_IN_CLOUD` for larger boards).
5. **`src/pages/ChatPage.tsx`**:
   - Live streaming conversation featuring the `Gemini Nano (on-device)` or `Gemini 3.8 Flash + Search Grounding` inference badge, deduplicated real-time message sync, and in-flight request guards.

---

## Chrome Gemini Nano Setup & Flags

To enable on-device Gemini Nano execution in Google Chrome:

1. Use **Google Chrome 139+ Desktop** (Dev, Canary, or Stable with built-in AI enabled).
2. Navigate to `chrome://flags/#prompt-api-for-gemini-nano` and set to **Enabled**.
3. Navigate to `chrome://flags/#optimization-guide-on-device-model` and set to **Enabled BypassPerfRequirement**.
4. Restart Chrome.
5. Navigate to `chrome://components` and find **Optimization Guide On Device Model**. Click **Check for update** to ensure the model download completes (approx. 1.5 GB).
6. Verify in DevTools Console: `await window.ai.languageModel.capabilities()`. The status will show `available: "readily"`.

*(Note: On browsers or devices without Gemini Nano, Verdict automatically and gracefully falls back to Gemini 3.8 Flash in the cloud via `PREFER_ON_DEVICE`.)*

---

## Local Setup & Development

### Prerequisites
- Node.js 20+
- pnpm 9+ or 10+
- Firebase CLI (`npm install -g firebase-tools`)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/shweta-behera/verdict.git
cd verdict
pnpm install
```

### 2. Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Populate your Firebase Project configuration:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_APPCHECK_DEBUG_TOKEN` (for local development App Check bypass)

### 3. Run Development Server
```bash
# Web application (Landing page + Web app at http://localhost:5173)
pnpm dev
# or
pnpm dev:web
```

### 4. Typecheck & Tests
```bash
# Typecheck all workspaces (root web, packages/core, packages/ui, functions)
pnpm typecheck

# Run unit tests
pnpm test
```

---

## Firebase Deployment

```bash
# Build all workspaces
pnpm build

# Deploy Hosting, Firestore Rules, and Functions
firebase deploy
```

---

## License

This project is licensed under the **Apache-2.0 License** - see the [LICENSE](LICENSE) file for details.
