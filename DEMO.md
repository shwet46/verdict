# Verdict — 3-Minute Demo Video Script

**Title:** Verdict: AI Shopping Verification with Firebase AI Logic Hybrid Inference  
**Target Duration:** Strict <= 3:00 (180 seconds)  
**Hackathon Track:** #BuildHybridAI 2026 (Firebase AI Logic)

---

### [0:00 – 0:25] Hook & Problem
- **Visual:** Split screen showing 12 messy shopping tabs (Amazon, Etsy, Reddit r/jewelry) with conflicting review ratings.
- **Narrator (Voiceover):**  
  *"We've all spent hours tab-hopping, trying to figure out if an item is legit. 'Stainless steel' that turns green after two weeks, five-star reviews written by bots, and drop-shippers charging a 400% markup. This is Verdict: an AI shopping verification assistant powered by Firebase AI Logic."*
- **Action:** Open `http://localhost:5173/` showing the clean, dark Gemini-style landing page. Click **"Open Verdict"**.

---

### [0:25 – 0:55] Hybrid AI & On-Device Nano Proof (Offline Test)
- **Visual:** Empty chat screen greeting *"Hello, Shweta"*. In the input dock, highlight the **Inference Mode selector** (`Auto`, `On-device`, `Cloud`).
- **Narrator:**  
  *"Verdict uses true hybrid inference. In Chrome 139+, it leverages Gemini Nano directly on your device via the W3C Prompt API, and falls back to Gemini 3.8 Flash in the cloud when live web search is required."*
- **Action:**
  1. Open Chrome DevTools -> **Network tab** -> set throttling to **Offline**.
  2. Ask in chat: *"What are the key ASTM standards for hypoallergenic titanium earrings?"*
  3. Hit Enter.
  4. Response streams instantly while completely offline.
  5. Point cursor to the native **`On-device` badge** (`MdMemory`) on the message footer.
- **Narrator:**  
  *"Zero wifi, zero server latency, complete privacy. The response reads `result.response.inferenceSource === 'ON_DEVICE'` directly from the Firebase AI Logic SDK."*

---

### [0:55 – 1:35] Pinterest Image Upload + Grounded Discovery & Verdict
- **Visual:** Re-enable network.
- **Action:**
  1. Click the photo icon in the floating pill (`MdAddPhotoAlternate`).
  2. Upload a photo of chunky gold huggie earrings spotted on Pinterest.
  3. Type prompt: *"Find matching earrings like these. Must be 316L stainless steel, hypoallergenic, under $40."*
  4. Hit Send.
- **Visual:**
  - Status stream transitions:
    1. *Understanding your request & locking requirements* -> Editable requirement chips appear (`Material: 316L`, `Budget: Under $40`, `Style: Huggie Hoops`).
    2. *Searching verified sellers* -> Step 1 runs in cloud with Google Search Grounding (`tools: [{ googleSearch: {} }]`).
    3. *Checking listing claims against independent evidence* -> Step 2 runs on-device structuring and audits claims.
    4. *Summarizing real reviews & calculating trust score*.
- **Narrator:**  
  *"Verdict chains cloud Google Search grounding to find real listings, then runs on-device Gemini Nano to audit the seller's claims line-by-line. Look at this Verdict Card:"*
- **Action:**
  - Expand **Claims Check**: Show green `MdCheckCircle` confirming ASTM F138 steel, and click the source link.
  - Expand **Reviews**: Show Reddit vs store breakdown and the **Trust Score: 93/100** with deterministic heuristic explanation.

---

### [1:35 – 2:10] Boards, Optimistic Save & Board Q&A
- **Action:**
  1. Click **"Save to Board"** on the #1 pick (Studex Pro Huggies) -> Select *"Summer Jewelry"* board.
  2. Instant optimistic save with undo toast.
  3. Navigate to **Boards** from the left rail.
  4. Click into *"Summer Jewelry"*: 4-item photo collage opens into a clean masonry grid.
  5. In the bottom **"Ask about this board"** pill, type: *"Which of these earrings has the most secure clasp for daily workouts?"*
  6. Response returns comparing item #1 and #3, highlighting the click-lock hinge, tagged with the `On-device` badge.
- **Narrator:**  
  *"For boards under 10 items, Verdict runs board Q&A on-device with zero server calls. When boards grow larger, it seamlessly routes to Gemini Flash."*

---

### [2:10 – 2:40] Chrome Extension (MV3 Capture Arm)
- **Visual:** Switch to an active Amazon store tab with a pair of cheap hoop earrings claiming "surgical steel".
- **Action:**
  1. Notice the subtle floating **"Check with Verdict"** badge in the corner.
  2. Click it -> Chrome Side Panel slides out smoothly.
  3. The side panel automatically extracts the page title, price, JSON-LD specs, and reviews.
  4. Side panel displays a **Warning: Maybe / Skip** verdict:
     *"Seller claims 316L steel in title, but specification table lists zinc alloy base with copper plating. High risk of allergic reaction."*
- **Narrator:**  
  *"On any store page, the MV3 Chrome extension side panel catches misleading claims before you check out."*
- **Action:**
  - Right-click an earring image on the page -> **"Find with Verdict"** -> side panel launches visual discovery immediately.

---

### [2:40 – 3:00] Summary & Open Source Call to Action
- **Visual:** Return to the web app `/trending` feed showcasing the Pinterest-style masonry grid with this week's verified products.
- **Narrator:**  
  *"Verdict combines Firebase AI Logic hybrid inference, Google Search Grounding, and Firestore vector search into a consumer shopping guardian. It is 100% free, open-source under Apache-2.0, and ready to use today."*
- **Ending Screen:**
  - Logo + **Verdict: Don't just shop. Get the verdict.**
  - GitHub: `github.com/shweta-behera/verdict`
  - #BuildHybridAI 2026
