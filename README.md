# Verdict: AI Shopping Verification Platform

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Firebase](https://img.shields.io/badge/Firebase-v13.0-orange.svg)](https://firebase.google.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB.svg)](https://react.dev/)
[![Cloud AI](https://img.shields.io/badge/AI-Gemini%20Flash%20-F59E0B.svg)](https://ai.google.dev/)

> **Don't just shop. Get the verdict.**  
> Verdict is an authoritative, privacy-first shopping verification platform engineered to protect consumers from misleading marketing, sponsored reviews, hidden product defects, and buyer's remorse. By unifying **on-device edge intelligence (Chrome Gemini Nano)** with **cloud-scale reasoning and real-time search grounding (Gemini Flash + Google Search)**, Verdict audits technical specifications, verifies merchant pricing, analyzes authentic community discussions, and delivers decisive **Buy**, **Maybe**, or **Skip** verdicts with objective Trust Scores.

---

## The Problem & The Hybrid AI Solution

### The Challenge with Modern E-Commerce
Consumers face an increasingly hostile shopping landscape:
- **Pervasive Fake Reviews**: Industry research indicates 30–40% of online customer reviews are incentivized, bot-generated, or merchant-curated.
- **Spec Sheet Inconsistencies**: Product descriptions frequently omit critical limitations, exaggerate capabilities, or use misleading marketing jargon.
- **Tab Overload & Fragmentation**: Shoppers waste hours cross-referencing Reddit threads, YouTube teardowns, spec sheets, and price histories across dozens of open tabs.

### How Verdict Solves It Through Hybrid AI
Verdict delivers a **two-tier hybrid inference pipeline** orchestrated via the **Firebase AI Logic SDK**:

1. **Edge Intelligence (On-Device via Gemini Nano)**:
   - **Zero Latency & Cost**: Runs locally within the user's browser using Chrome's Built-in AI (W3C Prompt API).
   - **Absolute User Privacy**: Shopping habits, intent constraints, private notes, and preliminary requirement extractions never leave the device.
   - **Edge Tasks**: User intent parsing, specification audit against requirements, review sentiment synthesis, deterministic 4-pillar trust scoring, and comparative shopping board Q&A.
2. **Cloud Reasoning (Gemini Flash + Google Search Grounding)**:
   - **Live Web Grounding**: Executes real-time search across global and regional retailers (Amazon, Flipkart, Myntra, Mia by Tanishq, CaratLane, Best Buy, Sephora, Nike, Ikea, Keychron, etc.) to discover active listings, verified prices, and in-stock merchant URLs.
   - **High-Capacity Processing**: Handles complex multimodal visual recognition (extracting product attributes from user-uploaded images or screenshots).
   - **Universal Resilience**: Acts as an automatic, seamless fallback (`InferenceMode.PREFER_ON_DEVICE`) whenever a client browser lacks on-device AI capabilities.
3. **True Hybrid Chaining**:
   - Verdict chains cloud discovery with on-device verification: **Step 1** queries Google Search Grounding in the cloud to retrieve real candidate product listings, and **Step 2** feeds those listings into Gemini Nano on-device to perform strict claim audits and compute the final Trust Score.

---

## System Architecture

```mermaid
flowchart LR
    classDef clientStyle fill:#0f172a,stroke:#3b82f6,stroke-width:2px,color:#f8fafc;
    classDef securityStyle fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#e0e7ff;
    classDef aiStyle fill:#141e33,stroke:#38bdf8,stroke-width:2px,color:#f0f9ff;
    classDef nanoStyle fill:#064e3b,stroke:#10b981,stroke-width:2px,color:#ecfdf5;
    classDef cloudStyle fill:#451a03,stroke:#f59e0b,stroke-width:2px,color:#fffbeb;
    classDef backendStyle fill:#431407,stroke:#f97316,stroke-width:2px,color:#fff7ed;
    classDef externalStyle fill:#18181b,stroke:#a1a1aa,stroke-width:2px,color:#f4f4f5;

    subgraph ClientLayer["🖥️ Client Interaction Layer (React 19)"]
        UI["Web App Shell<br/>(Vite · Tailwind v4 · Lenis)"]
        Chat["Chat & Multimodal Input<br/>(Text · Photos · Store URLs)"]
        Badge["Inference Telemetry Badge<br/>('Gemini Nano' vs 'Cloud Flash')"]
        Boards["Shopping Boards & Matrix<br/>(Side-by-Side Comparison)"]
        Markdown["Markdown Engine<br/>(Rich Streaming Renderer)"]
    end

    subgraph SecurityLayer["🛡️ Security & Dynamic Governance"]
        AppCheck["Firebase App Check<br/>(reCAPTCHA v3 & Debug Provider)"]
        RemoteConfig["Firebase Remote Config<br/>(Dynamic Thresholds & Routing)"]
    end

    subgraph HybridAI["🧠 Firebase AI Logic (Hybrid Inference Engine)"]
        Router["Hybrid Task Router<br/>(routing.ts · resolveInferenceMode)"]
        AIClient["Firebase AI Client SDK<br/>(getAI · GoogleAIBackend)"]
        
        subgraph LocalEdge["⚡ On-Device Execution (Chrome Gemini Nano)"]
            NanoIntent["Intent & Constraint Parsing<br/>(parseRequest)"]
            NanoClaims["Spec & Claim Verification<br/>(claimCheck)"]
            NanoReviews["Sentiment & Defect Extraction<br/>(summarizeReviews)"]
            NanoTrust["Trust Score Engine (0-100)<br/>(Heuristics + AI Scoring)"]
            NanoBoardQA["Board Comparative Q&A<br/>(runBoardQA <= 10 items)"]
        end

        subgraph CloudAI["☁️ Cloud Execution (Gemini 3.8 / 2.5 Flash)"]
            CloudSearch["Real-Time Product Discovery<br/>(discoverProducts + Search Grounding)"]
            CloudVision["Multimodal Visual Processing<br/>(Image & Screenshot Analysis)"]
            CloudFallback["Graceful Fallback Processing<br/>(When On-Device Unavailable)"]
        end
    end

    subgraph BackendLayer["⚡ Firebase Cloud Platform"]
        Auth["Firebase Authentication<br/>(Google OAuth & Guest Auth)"]
        Firestore[("Cloud Firestore<br/>(Real-Time Subcollections)")]
        Functions["Cloud Functions v2<br/>(Scheduled Aggregation & Reddit API)"]
        Hosting["Firebase Hosting<br/>(Global CDN Edge Deployment)"]
    end

    subgraph ExternalServices["🌐 External Live Data"]
        GoogleSearch["Google Search Grounding<br/>(Real-Time Web Intelligence)"]
        RedditAPI["Reddit OAuth & PullPush<br/>(Authentic Consumer Discussions)"]
        Retailers["Verified Global Retailers<br/>(Amazon · Flipkart · Myntra · Nike)"]
    end

    %% Link flows
    Chat --> UI
    UI --> AppCheck
    UI --> RemoteConfig
    UI --> Router

    AppCheck -->|Validates Tokens| AIClient
    AppCheck -->|Protects APIs| Functions
    AppCheck -->|Secures Access| Firestore

    RemoteConfig -->|Configures Policies| Router

    Router --> AIClient
    AIClient -->|InferenceMode.PREFER_ON_DEVICE| LocalEdge
    AIClient -->|InferenceMode.ONLY_IN_CLOUD| CloudAI

    CloudSearch -->|Grounded Queries| GoogleSearch
    GoogleSearch -->|Verified Listings| Retailers

    LocalEdge -->|Telemetry inferenceSource: ON_DEVICE| Badge
    CloudAI -->|Telemetry inferenceSource: IN_CLOUD| Badge

    UI --> Markdown
    UI --> Boards

    UI -->|Session & Auth| Auth
    Auth -->|Token Identity| Firestore
    UI -->|Real-Time Listeners onSnapshot| Firestore
    Functions -->|Scheduled Sync & Ingestion| Firestore
    Functions -->|Defect Pattern Scraping| RedditAPI
    Hosting -->|Serves Web Assets| UI

    class UI,Chat,Badge,Boards,Markdown clientStyle;
    class AppCheck,RemoteConfig securityStyle;
    class Router,AIClient aiStyle;
    class NanoIntent,NanoClaims,NanoReviews,NanoTrust,NanoBoardQA nanoStyle;
    class CloudSearch,CloudVision,CloudFallback cloudStyle;
    class Auth,Firestore,Functions,Hosting backendStyle;
    class GoogleSearch,RedditAPI,Retailers externalStyle;
```

---

## Core Capabilities & Features

### 1. Hybrid Inference with Live Telemetry
- **Intelligent Dual-Engine Routing**: Every request evaluates prompt complexity, token estimates, image payloads, and browser capabilities before routing to on-device or cloud inference.
- **Inference Telemetry Badge**: The UI transparently presents where every response was computed (`Gemini Nano (on-device)` in emerald green or `Gemini 3.8 Flash + Search Grounding` in amber), sourced directly from native SDK response metadata (`response.inferenceSource`).

### 2. Live Multi-Store Grounding
- Searches live retail inventory via Google Search Grounding rather than static training datasets.
- Verified store extractors for **Amazon, Flipkart, Myntra, Nykaa, Croma, Reliance Digital, Vijay Sales, Meckeys, Keychron, Mia by Tanishq, CaratLane, BlueStone, Etsy, Quince, Mejuri, Sephora, Nike, Best Buy, Ikea, and Target**.
- Live pricing in local currencies (**INR `₹`** and **USD `$`**) with deep links directly to verified product pages.

### 3. Decisive Verdicts & 4-Pillar Trust Score (0–100)
- **Authoritative Decisions**: Products receive an unambiguous verdict:
  - **Buy**: Confirmed authentic specifications, solid community sentiment, verified seller, high reliability.
  - **Maybe**: Tradeoffs detected (e.g. mediocre battery life, software quirks, slight price inflation).
  - **Skip**: High defect recurrence, suspicious review skew, unverified specifications, or bad value.
- **Deterministic Review Authenticity Analysis**:
  1. *Duplicate Phrasing Score* (0–20): Identifies syndicated and copied review templates.
  2. *Burst Timing Score* (0–20): Detects unnatural clusters of 5-star ratings posted within short temporal windows.
  3. *Incentivized Keyword Score* (0–20): Flags sponsored tokens ("free product", "promotion", "gifted", "brand ambassador").
  4. *Rating Skew Score* (0–20): Analyzes unnatural bimodal or 5-star distributions lacking substantive feedback.
  - *Combined with AI Semantic Judgment* (0–20) for a comprehensive 0–100 score.

### 4. Interactive 4-Way Side-by-Side Comparison
- Compare up to 4 shortlisted products side-by-side in an interactive comparison modal.
- Includes spec-by-spec validation, claim audit status, verified pricing, seller identity, and direct image failure fallbacks.

### 5. Multimodal Visual Recognition
- Upload photos or screenshots of physical items, apparel, or electronics.
- Gemini extracts visual attributes, color codes, silhouette, materials, and form factors to identify matching products across verified stores.

### 6. Shopping Boards & On-Device Board Q&A
- Group saved verdicts into custom shopping boards (e.g., "Home Office Setup", "Winter Wardrobe").
- **Private Board Q&A (`runBoardQA`)**: Ask natural language comparative questions across saved items (e.g., *"Which of these monitors has the best color accuracy for video editing?"*). Boards with $\le$ 10 items process 100% on-device for total privacy.

### 7. Resilient Offline & Optimistic Sync
- Full functionality for guest users via optimistic local storage.
- Instant, flicker-free reconciliation with Cloud Firestore when users authenticate with Google Sign-In.

---

## Firebase Technology Stack & Tooling

Verdict utilizes the complete Firebase ecosystem to deliver a secure, scalable, and responsive application:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              VERDICT FIREBASE INTEGRATIONS                             │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Firebase Service         │ Implementation Role in Verdict                              │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 🧠 Firebase AI Logic     │ Dual-engine SDK managing on-device Gemini Nano & cloud      │
│   (firebase/ai)          │ Gemini Flash inference, structured schemas & search tools.  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 🛡️ Firebase App Check    │ Production reCAPTCHA v3 & REST debug token provider to     │
│   (firebase/app-check)   │ prevent unauthorized model usage & API quota abuse.         │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 🎛️ Firebase Remote Config│ Dynamic zero-downtime control over AI routing policies,     │
│   (firebase/remote-config│ token thresholds, model versions, and trending categories.  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 🗄️ Cloud Firestore      │ Real-time NoSQL database with offline persistence, snapshot │
│   (firebase/firestore)   │ listeners, subcollections, and strict owner-based rules.    │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 🔐 Firebase Auth         │ Frictionless Google OAuth & Anonymous authentication with   │
│   (firebase/auth)        │ automatic guest-to-user session migration.                  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ ⚡ Cloud Functions v2    │ Serverless TypeScript microservices for scheduled trending  │
│   (firebase-functions/v2)│ curation, Reddit community crawling, and watchlist alerts.  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 🚀 Firebase Hosting      │ Global edge CDN serving optimized Vite React 19 SPA bundles │
│   (firebase.json)        │ with automatic rewrite rules and cache headers.             │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

### 1. Firebase AI Logic (`firebase/ai`)
The core reasoning engine of Verdict is built directly on the official Firebase AI Logic SDK (`firebase/ai`), leveraging its native support for hybrid on-device and cloud model execution:
- **Client Initialization**: Configured in `packages/core/src/ai/client.ts` using `getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true })`.
- **Hybrid Inference Modes**:
  - `InferenceMode.PREFER_ON_DEVICE`: Used for intent parsing (`parseRequest`), spec auditing (`claimCheck`), review summaries (`summarizeReviews`), Trust Score calculations (`trustScore`), and board Q&A (`runBoardQA`). If Gemini Nano is ready in Chrome, it executes locally at zero cost; otherwise, it falls back to Gemini Flash in the cloud.
  - `InferenceMode.ONLY_IN_CLOUD`: Dedicated to real-time product discovery (`discoverProducts`) requiring `tools: [{ googleSearch: {} }]` and multimodal image processing.
  - `InferenceMode.ONLY_ON_DEVICE`: Enforces strict local execution when users toggle "On-device only" in settings.
- **Inference Source Verification**: Uses `getInferenceSource(response)` to inspect the native `response.inferenceSource` (`"ON_DEVICE"` vs `"IN_CLOUD"`) and display it in real time on the UI.
- **Structured Schema Adherence**: Strict output parsing using Firebase AI Logic `Schema` types (`Schema.object`, `Schema.array`, `Schema.string`, `Schema.enum`) paired with client-side Zod validation.

### 2. Firebase App Check (`firebase/app-check`)
App Check serves as the essential security gatekeeper for Verdict:
- Protects Firebase AI Logic generative endpoints, Cloud Functions, and Cloud Firestore from unauthorized traffic, automated scrapers, and quota depletion.
- **Production Provider**: Uses `ReCaptchaV3Provider` with invisible risk-based score verification.
- **Developer / CI Provider**: Implements a custom direct debug token provider (`createDebugTokenProvider`) in `packages/core/src/firebase/appcheck.ts` that exchanges debug tokens directly with the Firebase App Check REST API. This enables automated headless testing in Vitest and CI pipelines without loading third-party reCAPTCHA scripts.
- **Limited-Use Tokens**: Enables `useLimitedUseAppCheckTokens: true` on AI Logic instances to mitigate replay attacks.

### 3. Firebase Remote Config (`firebase/remote-config`)
Verdict uses Remote Config as a dynamic runtime control plane to govern AI routing policies and thresholds in real time without requiring application rebuilds or redeployments:
- **Configured Parameters** (`remoteconfig.template.json`):
  - `ai_cloud_model`: Specifies the active cloud model (default: `gemini-3.8-flash`).
  - `ai_token_threshold`: Sets the token cutoff for on-device vs cloud routing (default: `1000`).
  - `force_cloud_for_images`: Forces cloud inference when image data is detected (default: `true`).
  - `enable_search_grounding`: Toggles Google Search Grounding for discovery (default: `true`).
  - `board_item_limit_on_device`: Sets the maximum items on a board before offloading board Q&A to cloud (default: `10`).
  - `trending_categories`: Array of curated product categories to monitor in background cron jobs.
- **Client Implementation**: Initialized with safe defaults in `packages/core/src/firebase/remoteconfig.ts` using `fetchAndActivate()` and a 0-second cache interval in development mode.

### 4. Cloud Firestore (`firebase/firestore`)
Firestore provides real-time persistence, reactive subscriptions, and seamless client state synchronization:
- **Hierarchical Data Architecture**:
  - `/users/{uid}/chats/{chatId}`: Top-level conversation metadata.
  - `/users/{uid}/chats/{chatId}/messages/{messageId}`: Real-time message thread with structured product verdicts and grounding metadata.
  - `/users/{uid}/boards/{boardId}`: Shopping boards.
  - `/users/{uid}/boards/{boardId}/items/{itemId}`: Individual saved product verdicts and user annotations.
  - `/trending/{weekId}`: Publicly readable weekly trending curated products.
  - `/reviewCache/{docId}`: Authenticated cache for processed review heuristics.
- **Real-Time Reactive UI**: Uses `onSnapshot` listeners to stream message updates, board item additions, and price drop updates instantaneously to the React UI without polling.
- **Granular Security Rules** (`firestore.rules`):
  - Strictly restricts `/users/{uid}/**` access to the authenticated user matching `request.auth.uid == uid`.
  - Grants public read access to `/trending/{weekId}` while restricting write access exclusively to Cloud Functions via Firebase Admin SDK.

### 5. Firebase Authentication (`firebase/auth`)
Verdict provides a frictionless onboarding experience:
- **Multi-Method Support**: Google OAuth via `GoogleAuthProvider` for authenticated profiles alongside `signInAnonymously()` for instant guest access.
- **Seamless State Migration**: Automatically reconciles local storage guest chats and saved boards to the user's permanent Firestore account upon authentication without data loss.
- **Identity Passing**: Auth tokens automatically propagate to Firebase AI Logic and Firestore requests to enforce security policies.

### 6. Cloud Functions for Firebase (v2, TypeScript)
Deployed on 2nd-generation serverless Cloud Run infrastructure (`functions/src/`):
- **`aggregateTrending` & `aggregateTrendingScheduler`**: Scheduled background worker running on Cloud Scheduler. Scrapes, validates, and writes top-performing, high-trust consumer products into the `/trending` collection.
- **`recheckWatchlist` & `recheckWatchlistScheduler`**: Daily cron checking saved board items for price drops, stock changes, and new recall notices.
- **`redditSearch`**: Callable function (`onCall`) connecting to the official Reddit OAuth API (with unauthenticated PullPush fallback). Searches subreddits like `r/BuyItForLife`, `r/gadgets`, `r/SkincareAddiction`, and `r/MechanicalKeyboards` for raw, unfiltered user feedback and known recurring defects.
- **`semanticSearch` & `embedText`**: Generates text embeddings for cached reviews and provides vector-based semantic retrieval.
- **`deleteUserData`**: GDPR/CCPA compliant privacy function that recursively deletes all user chats, messages, and boards upon request.

### 7. Firebase Hosting
- Fast, secure edge delivery configured via `firebase.json`.
- Automatic SPA URL rewrites routing all traffic to `/index.html`.
- Production bundle optimization using Vite, delivering minified ES modules with aggressive immutable asset caching for fonts and static media.

---

## Exact Code File Traceability

Every AI call and Firebase service integration in Verdict is cleanly organized and traceable:

| File Path | Firebase / AI Integration | Key Symbols & Responsibilities |
|:---|:---|:---|
| **`packages/core/src/ai/client.ts`** | `firebase/ai` | `getAIInstance()`, `createModel()`, `getInferenceSource()`, `GoogleAIBackend`, `InferenceMode` mappings. |
| **`packages/core/src/ai/routing.ts`** | `firebase/remote-config` | `resolveInferenceMode()`: Evaluates task type, user preference, token count, and Remote Config flags. |
| **`packages/core/src/ai/tasks.ts`** | `firebase/ai` | Core AI tasks: `parseRequest`, `discoverProducts` (Cloud + Search Grounding), `claimCheck`, `summarizeReviews`, `rankAndVerdict`. |
| **`packages/core/src/ai/trustScore.ts`** | Deterministic Heuristics | `analyzeReviewHeuristics()`, `buildTrustScore()`: 4-pillar review authenticity evaluation. |
| **`packages/core/src/firebase/app.ts`** | `firebase/app` | `getFirebaseApp()`: Singleton Firebase App initialization. |
| **`packages/core/src/firebase/appcheck.ts`** | `firebase/app-check` | `initAppCheck()`: Configures reCAPTCHA v3 or custom REST debug token provider. |
| **`packages/core/src/firebase/remoteconfig.ts`** | `firebase/remote-config` | `initRemoteConfig()`, `getConfigValue()`, `getConfigBoolean()`: Dynamic runtime policy governance. |
| **`packages/core/src/firebase/firestore.ts`** | `firebase/firestore` | Database collections and typed document helpers. |
| **`packages/core/src/firebase/auth.ts`** | `firebase/auth` | `signInWithGoogle()`, `signInAsGuest()`, `signOutUser()`, user session observers. |
| **`packages/core/src/firebase/chatService.ts`** | `firebase/firestore` | `subscribeMessages()`, `sendUserMessage()`, optimistic local storage synchronization. |
| **`packages/core/src/firebase/boardService.ts`** | `firebase/firestore` & `firebase/ai` | `saveVerdictToBoard()`, `subscribeBoards()`, `runBoardQA()` (on-device comparative Q&A). |
| **`functions/src/aggregateTrending.ts`** | `firebase-admin` & Functions v2 | Scheduled pipeline curating verified products for the trending showcase. |
| **`functions/src/redditSearch.ts`** | Functions v2 | OnCall function crawling Reddit discussions for real-world product reliability. |
| **`src/pages/ChatPage.tsx`** | React 19 Client UI | Streaming assistant conversation, live inference source badges, and interactive verdict rendering. |

---

## Chrome Gemini Nano Setup Guide

Verdict supports zero-latency, private on-device execution using Google Chrome's Built-in AI:

1. **Browser Requirement**: Use **Google Chrome 139+** (Dev, Canary, or Stable with Built-in AI flags enabled).
2. **Enable Flags**:
   - Open `chrome://flags/#prompt-api-for-gemini-nano` $\rightarrow$ Set to **Enabled**.
   - Open `chrome://flags/#optimization-guide-on-device-model` $\rightarrow$ Set to **Enabled BypassPerfRequirement**.
3. **Restart Chrome**.
4. **Download the On-Device Model**:
   - Navigate to `chrome://components`.
   - Locate **Optimization Guide On Device Model**.
   - Click **Check for update** and wait for the model to download (approx. 1.5 GB).
5. **Verify Installation**:
   - Open Chrome DevTools Console (`F12`) and run:
     ```javascript
     await window.ai.languageModel.capabilities();
     // Should return: { available: "readily", ... }
     ```

> **Note on Compatibility**: If Gemini Nano is not available on the client device (e.g. mobile Safari, unsupported desktop browsers), Verdict automatically and gracefully executes tasks via Gemini Flash in the cloud via `InferenceMode.PREFER_ON_DEVICE`.

---

## Monorepo Project Structure

```text
verdict/
├── package.json                 # Monorepo root configuration (pnpm workspace)
├── pnpm-workspace.yaml          # Workspace definitions (web, core, ui, functions)
├── firebase.json                # Firebase Hosting, Firestore, Functions & Remote Config
├── firestore.rules              # Cloud Firestore row-level security rules
├── firestore.indexes.json       # Composite database indexes
├── remoteconfig.template.json   # Remote Config parameters and default thresholds
│
├── src/                         # Web Application Surface (React 19, Vite, Tailwind v4)
│   ├── main.tsx                 # Client entry point
│   ├── App.tsx                  # Application routing & layout shell
│   ├── pages/                   # Application views
│   │   ├── LandingPage.tsx      # Interactive hero, product demo & feature showcase
│   │   ├── ChatPage.tsx         # Real-time hybrid AI shopping verification interface
│   │   ├── NewChatPage.tsx      # Multimodal prompt bar & category starter pills
│   │   ├── BoardsPage.tsx       # Shopping boards management & Board Q&A modal
│   │   ├── BoardDetailPage.tsx  # Board item matrix & 4-way comparison view
│   │   ├── TrendingPage.tsx     # Verified trending products curated by Cloud Functions
│   │   └── SettingsPage.tsx     # Inference preference toggles (Auto, On-Device, Cloud)
│   ├── contexts/                # Authentication & application state
│   └── components/fancy/        # Fluid micro-interactions & motion primitives
│
├── packages/
│   ├── core/                    # Shared Core Logic (@verdict/core)
│   │   ├── src/ai/              # Firebase AI Logic SDK client, hybrid router & tasks
│   │   │   ├── client.ts        # getAI, GoogleAIBackend, createModel, inference source
│   │   │   ├── routing.ts       # resolveInferenceMode & dynamic task policies
│   │   │   ├── tasks.ts         # discoverProducts, claimCheck, summarizeReviews, verdicts
│   │   │   └── trustScore.ts    # Deterministic 4-pillar review authenticity engine
│   │   ├── src/firebase/        # Firebase service wrappers
│   │   │   ├── app.ts           # Firebase app singleton
│   │   │   ├── appcheck.ts      # reCAPTCHA v3 & headless REST debug token provider
│   │   │   ├── auth.ts          # Google OAuth & anonymous authentication
│   │   │   ├── firestore.ts     # Firestore database connection & typed collections
│   │   │   ├── remoteconfig.ts  # Remote Config initialization & parameter getters
│   │   │   ├── chatService.ts   # Real-time chat sync & local storage reconciliation
│   │   │   └── boardService.ts  # Wishlist management & private on-device board Q&A
│   │   └── src/schemas/         # Zod schemas for structured AI generation & validation
│   │
│   └── ui/                      # Design System Components (@verdict/ui)
│       └── src/components/      # VerdictCard, ComparisonModal, MarkdownContent, Chip, etc.
│
└── functions/                   # Cloud Functions v2 (TypeScript on Cloud Run)
    └── src/
        ├── index.ts             # Function exports
        ├── aggregateTrending.ts # Scheduled trending product curation worker
        ├── recheckWatchlist.ts  # Scheduled price drop & spec alert monitor
        ├── redditSearch.ts      # Callable Reddit OAuth review scraper
        ├── semanticSearch.ts    # Vector embedding search over cached reviews
        ├── embedText.ts         # Text embedding generator
        └── deleteUserData.ts    # GDPR user data erasure handler
```

---

## Local Setup & Development

### Prerequisites
- **Node.js**: `v20.x` or later
- **pnpm**: `v9.x` or `v10.x`
- **Firebase CLI**: `npm install -g firebase-tools`
- **Google Chrome**: `139+` (optional, for on-device Gemini Nano testing)

### 1. Clone & Install
```bash
git clone https://github.com/shweta-behera/verdict.git
cd verdict
pnpm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Populate with your Firebase project credentials:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_APPCHECK_DEBUG_TOKEN=your_appcheck_debug_token
```

### 3. Start Development Server
```bash
# Starts the Vite development server with Hot Module Replacement (HMR)
pnpm dev
```
The application will be accessible at `http://localhost:5173`.

### 4. Code Quality & Automated Testing
```bash
# Typecheck all workspaces (root, @verdict/core, @verdict/ui, functions)
pnpm typecheck

# Run unit tests across the monorepo
pnpm test
```

---

## Production Deployment

### 1. Build All Workspaces
```bash
pnpm build
```

### 2. Deploy to Firebase
Deploy Hosting, Firestore Rules, Composite Indexes, Remote Config, and Cloud Functions:
```bash
firebase deploy
```

To deploy specific targets individually:
```bash
# Deploy static web assets to Firebase Hosting
firebase deploy --only hosting

# Deploy Firestore Security Rules & Indexes
firebase deploy --only firestore

# Deploy Cloud Functions v2
firebase deploy --only functions

# Deploy Remote Config template
firebase deploy --only remoteconfig
```

---

## License

This project is open source and distributed under the **Apache-2.0 License**. See the [LICENSE](LICENSE) file for complete details.
