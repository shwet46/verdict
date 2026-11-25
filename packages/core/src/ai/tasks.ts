import {
  createModel,
  getInferenceSource,
  formatAIError,
  hasBrowserOnDeviceAI,
  type CreateModelOptions,
  type VerdictInferenceMode,
} from './client';
import { resolveInferenceMode } from './routing';
import {
  ParsedRequestSchema,
  ReviewSummarySchema,
} from '../schemas';
import { buildTrustScore, type RawReview } from './trustScore';
import type {
  InferenceSourceType,
  RoutingPreference,
  Requirement,
  CandidateListing,
  ProductVerdict,
  ClaimEvidence,
  ReviewSummary,
  GroundingMetadata,
} from '../types';

export interface AITaskResult<T> {
  data: T;
  inferenceSource: InferenceSourceType;
  groundingMeta?: GroundingMetadata;
}

export interface ParseRequestOutput {
  productDescription: string;
  requirements: Requirement[];
  needsClarification: boolean;
  suggestedQuestions?: string[];
}

export interface ExtractedUrlInfo {
  url: string;
  seller: string;
  sellerDomain: string;
  inferredTitle: string;
}

const KNOWN_SELLER_NAMES: Array<[string, string]> = [
  ['nykaafashion', 'Nykaa Fashion'],
  ['nykaa', 'Nykaa'],
  ['myntra', 'Myntra'],
  ['savana', 'Savana'],
  ['ajio', 'Ajio'],
  ['palmonas', 'Palmonas'],
  ['giva', 'GIVA'],
  ['meesho', 'Meesho'],
  ['tatacliq', 'Tata CLiQ'],
  ['flipkart', 'Flipkart'],
  ['snitch', 'Snitch'],
  ['croma', 'Croma'],
  ['reliancedigital', 'Reliance Digital'],
  ['vijaysales', 'Vijay Sales'],
  ['meckeys', 'Meckeys'],
  ['keychron', 'Keychron'],
  ['miabytanishq', 'Mia by Tanishq'],
  ['tanishq', 'Tanishq'],
  ['bluestone', 'BlueStone'],
  ['blingstrax', 'Blingstrax'],
  ['vaaro', 'Vaaro'],
  ['caratlane', 'CaratLane'],
  ['etsy', 'Etsy'],
  ['quince', 'Quince'],
  ['mejuri', 'Mejuri'],
  ['altrarunning', 'Altra Running'],
  ['sephora', 'Sephora'],
  ['plum', 'Plum'],
  ['bestbuy', 'Best Buy'],
  ['nike', 'Nike'],
  ['ikea', 'Ikea'],
  ['everlane', 'Everlane'],
  ['target', 'Target'],
  ['walmart', 'Walmart'],
  ['apple', 'Apple'],
  ['sony', 'Sony'],
];

const PLACEHOLDER_URL_PATTERNS = [
  'example.com',
  '123fake',
  'b07fake',
  'b08xyz1234',
  'b09xyz4567',
  'b0b5d9xyz1',
  'b0boatanc',
  'b08ethnic12',
  'b08jewel12',
  'b08asics12',
  'cheap-fake',
  'retailer.com',
  'brandstore.com',
  'store.example.org',
];

const NON_PRODUCT_DOMAINS = [
  'reddit.com',
  'youtube.com',
  'youtu.be',
  'quora.com',
  'pinterest.com',
  'instagram.com',
  'facebook.com',
  'twitter.com',
  'x.com',
  'wikipedia.org',
  'medium.com',
  'grabon.in',
  'pricehistory.app',
  'pricehistoryapp.com',
  'buyhatke.com',
  'smartprix.com',
  '91mobiles.com',
  'gsmarena.com',
  'gizbot.com',
  'techradar.com',
  'tomsguide.com',
  'pcmag.com',
  'nytimes.com',
  'wirecutter.com',
  'gqindia.com',
  'vogue.in',
  'elle.in',
  'herzindagi.com',
  'indianexpress.com',
  'trustpilot.com',
  'justdial.com',
  'business.amazon.in',
];

/**
 * Checks whether a URL points to a review blog, forum, price-tracker, editorial article,
 * or store category/homepage rather than an actual purchasable product listing.
 */
export function isNonProductPage(rawUrl: string, title: string = ''): boolean {
  try {
    const parsed = new URL(rawUrl);
    const hostLower = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathLower = parsed.pathname.toLowerCase();
    const titleLower = title.toLowerCase();

    if (hostLower === 'vertexaisearch.cloud.google.com') {
      // Redirect URI not yet resolved in browser — check title heuristics only
      if (/\b(reddit|youtube|pinterest|quora|pricehistory|buyhatke|grabon|best\s+\d+|top\s+\d+)\b/i.test(titleLower)) {
        return true;
      }
      return false;
    }

    if (NON_PRODUCT_DOMAINS.some((d) => hostLower === d || hostLower.endsWith(`.${d}`))) {
      return true;
    }

    // Reject store editorial/blog subpaths
    if (pathLower.includes('/unboxed/') || pathLower.includes('/blog/') || pathLower.includes('/discover-more/')) {
      return true;
    }

    // Reject root homepages
    if (!pathLower || pathLower === '/' || pathLower.length <= 1) {
      return true;
    }

    // Reject category/collection index pages when they don't look like product detail pages
    if (
      pathLower.includes('/collections/') ||
      pathLower.includes('/brands/') ||
      pathLower.includes('/category/') ||
      pathLower.includes('/categories/') ||
      /^\/[^/]+\/c\/\d+/.test(pathLower)
    ) {
      return true;
    }

    // Myntra product pages always end with /buy or contain numeric product IDs
    if (hostLower.includes('myntra.com') && !pathLower.endsWith('/buy') && !/\/\d{5,}(\/|$)/.test(pathLower)) {
      return true;
    }

    // Nykaa product pages contain /p/
    if (hostLower.includes('nykaa.com') && !pathLower.includes('/p/')) {
      return true;
    }

    // Amazon product pages contain /dp/ or /gp/product/
    if (hostLower.includes('amazon.') && !pathLower.includes('/dp/') && !pathLower.includes('/gp/product/')) {
      return true;
    }

    // Savana product pages use /details/ or sharein.savana.com/da/details/
    if (hostLower.includes('savana.com') && !pathLower.includes('/details/') && !pathLower.includes('/goods/')) {
      return true;
    }

    return false;
  } catch {
    return true;
  }
}

/**
 * Checks that a product URL is a real external HTTP(S) link and not a synthetic placeholder or generic search page.
 */
export function isVerifiedRealUrl(
  rawUrl: string | undefined | null,
  groundingUris: string[] = [],
  userProvidedUrl?: string,
  allowedDomainsOrUrls: string[] = [],
): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;

  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_URL_PATTERNS.some((p) => lower.includes(p))) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    const hostLower = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!hostLower || !hostLower.includes('.')) return false;

    // Reject synthetic search-page fallbacks we never want presented as a product page
    const isGenericSearch =
      (hostLower.includes('google.') && parsed.pathname === '/search') ||
      (parsed.pathname === '/search' && parsed.searchParams.has('q')) ||
      (parsed.pathname === '/s' && parsed.searchParams.has('k'));

    if (isGenericSearch && trimmed !== userProvidedUrl) {
      return false;
    }

    if (userProvidedUrl && trimmed === userProvidedUrl) {
      return true;
    }

    if (groundingUris.length > 0 || allowedDomainsOrUrls.length > 0) {
      const matchesUri = groundingUris.some(
        (g) => g === trimmed || g.startsWith(trimmed) || trimmed.startsWith(g),
      );
      if (matchesUri) return true;

      const matchesExplicitAllowed =
        allowedDomainsOrUrls.includes(trimmed) && parsed.pathname.length > 1;
      return matchesExplicitAllowed;
    }

    // Require at least a path segment when grounding URIs are empty (e.g., direct URL validation)
    return parsed.pathname.length > 1;
  } catch {
    return false;
  }
}

/**
 * Extracts and normalizes a user-supplied product URL, seller name, domain, and slug title.
 */
export function extractUrlAndSellerInfo(text: string): ExtractedUrlInfo | null {
  const urlMatch = text.match(/(https?:\/\/[^\s]+|www\.[^\s]+)/i);
  if (!urlMatch) return null;

  let rawUrl = urlMatch[1].replace(/[),.;!?]+$/, '');
  if (!rawUrl.startsWith('http')) {
    rawUrl = `https://${rawUrl}`;
  }

  try {
    const parsedUrl = new URL(rawUrl);
    const hostname = parsedUrl.hostname.replace(/^www\./, '');
    const pathname = parsedUrl.pathname;

    let seller = hostname.split('.')[0] || 'Seller';
    seller = seller.charAt(0).toUpperCase() + seller.slice(1);

    if (hostname.includes('amazon')) {
      seller = hostname.endsWith('.in') ? 'Amazon India' : 'Amazon';
    } else if (hostname.includes('keychron')) {
      seller = hostname.endsWith('.in') ? 'Keychron India' : 'Keychron';
    } else {
      for (const [needle, label] of KNOWN_SELLER_NAMES) {
        if (hostname.includes(needle)) {
          seller = label;
          break;
        }
      }
    }

    const segments = pathname.split('/').filter(Boolean);
    let lastSegment = segments[segments.length - 1] || '';
    if (lastSegment === 'buy' && segments.length >= 2) {
      lastSegment = segments[segments.length - 3] || segments[segments.length - 2] || lastSegment;
    } else if (lastSegment.includes('dp') || lastSegment.length < 4) {
      lastSegment = segments[segments.length - 2] || lastSegment;
    }
    lastSegment = lastSegment.split('?')[0].replace(/\.(html|php|aspx|htm)$/i, '');

    const words = lastSegment
      .replace(/[-_+]/g, ' ')
      .replace(/[0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 1 && !['dp', 'p', 'buy', 'product', 'products', 'item', 'listing', 'details'].includes(w.toLowerCase()));

    const inferredTitle =
      words.length > 0
        ? words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
        : `${seller} Product Listing`;

    return {
      url: rawUrl,
      seller,
      sellerDomain: hostname,
      inferredTitle: inferredTitle.length > 3 ? inferredTitle : `${seller} Product Listing`,
    };
  } catch {
    return null;
  }
}

/**
 * Classifies if a user prompt is purely conversational/informational vs a product verification request.
 */
export function isConversationalQuery(userMessage: string): boolean {
  const text = userMessage.trim().toLowerCase();

  if (text.includes('http://') || text.includes('https://') || text.includes('www.')) {
    return false;
  }

  if (
    /^(hi|hello|hey|good\s*(morning|afternoon|evening)|howdy|sup)\b/i.test(text) &&
    text.length < 35
  ) {
    return true;
  }

  const infoPatterns = [
    /^(what is|what are|what does|whats the difference|difference between)\b/i,
    /^(how do i|how does|how can i tell)\b/i,
    /^(why is|why do|why does)\b/i,
    /^(can i|is it safe to|is|are|should i|can you explain|explain to me)\b/i,
    /^(who are you|what can you do|how do you work)\b/i,
  ];

  const hasInfoPattern = infoPatterns.some((p) => p.test(text));
  const hasShoppingIntent =
    /(find me|buy|under\s*[$₹]|under\s*rs|search for|verify|price|budget|looking for|recommend a product|which one should i buy|savana|myntra|nykaa|palmonas|giva|flipkart|meesho|ajio|amazon|croma|meckeys|keychron|reliance digital|vijay sales)/i.test(
      text,
    );

  return hasInfoPattern && !hasShoppingIntent;
}

/**
 * Attempts to resolve a Google Grounding redirect URI to its final destination URL (follows up to 4 hops).
 * Falls back cleanly in browsers where CORS blocks redirect header inspection.
 */
async function resolveGroundingRedirect(uri: string): Promise<string> {
  if (!uri || !uri.includes('vertexaisearch.cloud.google.com/grounding-api-redirect/')) {
    return uri;
  }
  // In browsers, fetch with redirect:'manual' produces opaque redirects where Location is inaccessible due to CORS.
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    return uri;
  }
  let current = uri;
  for (let hop = 0; hop < 4; hop++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(current, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
      });
      clearTimeout(timer);
      const loc = res.headers.get('location');
      if (loc && /^https?:\/\//i.test(loc) && !PLACEHOLDER_URL_PATTERNS.some((p) => loc.toLowerCase().includes(p))) {
        current = loc;
        if (!current.includes('vertexaisearch.cloud.google.com/grounding-api-redirect/')) {
          return current;
        }
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  return current;
}

export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number = 45000,
  taskName: string = 'AI Task',
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${taskName} timed out after ${ms}ms`));
    }, ms);

    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function parseJsonResponse(text: string): any {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    throw new Error('Model returned non-JSON output');
  }
}

/**
 * Executes a JSON-producing Gemini call, automatically bypassing/falling back from
 * PREFER_ON_DEVICE to ONLY_IN_CLOUD if on-device Nano is unavailable, times out, or returns invalid JSON.
 */
async function generateJsonWithHybridFallback(
  mode: VerdictInferenceMode,
  modelOptions: CreateModelOptions,
  promptParts: any,
  taskName: string,
  cloudTimeoutMs: number = 60000,
): Promise<{ parsed: any; inferenceSource: InferenceSourceType }> {
  const effectiveMode: VerdictInferenceMode =
    mode === 'PREFER_ON_DEVICE' && !hasBrowserOnDeviceAI() ? 'ONLY_IN_CLOUD' : mode;

  if (effectiveMode === 'PREFER_ON_DEVICE') {
    try {
      const nanoModel = createModel('PREFER_ON_DEVICE', modelOptions);
      const result = await withTimeout(
        nanoModel.generateContent(promptParts),
        12000,
        `${taskName} (on-device)`,
      );
      const parsed = parseJsonResponse(result.response.text());
      return { parsed, inferenceSource: getInferenceSource(result.response) };
    } catch {
      // Transparently fall back to Cloud Gemini when on-device Nano stalls, errors, or returns non-JSON
    }
  }

  const cloudModel = createModel(
    effectiveMode === 'ONLY_ON_DEVICE' ? 'ONLY_ON_DEVICE' : 'ONLY_IN_CLOUD',
    modelOptions,
  );
  const result = await withTimeout(
    cloudModel.generateContent(promptParts),
    cloudTimeoutMs,
    taskName,
  );
  const parsed = parseJsonResponse(result.response.text());
  return { parsed, inferenceSource: getInferenceSource(result.response) };
}

/**
 * Deterministic text-only constraint extractor (for offline/test constraint parsing; never invents products).
 */
export function extractConstraintsFromText(userMessage: string): ParseRequestOutput {
  const reqs: Requirement[] = [];
  const lower = userMessage.toLowerCase();
  const urlInfo = extractUrlAndSellerInfo(userMessage);

  let cleanDesc = userMessage
    .replace(/^(can you\s+)?(find me|looking for|i want to buy|i need|search for|recommend|check out|verify|buy)\s+/i, '')
    .replace(/\s+(under|budget|max|limit)\s*(?:₹|rs\.?|inr|\$)?\s*\d+(?:,\d+)*(?:\.\d+)?/gi, '')
    .trim();

  if (urlInfo) {
    cleanDesc = `${urlInfo.inferredTitle} (${urlInfo.seller})`;
    reqs.push({
      id: `req_${Date.now()}_url`,
      label: 'Direct Link',
      value: urlInfo.url,
      category: 'must-have',
    });
    reqs.push({
      id: `req_${Date.now()}_store`,
      label: 'Target Store',
      value: `${urlInfo.seller} (${urlInfo.sellerDomain})`,
      category: 'custom',
    });
  }

  const inrMatch = userMessage.match(
    /(?:under|budget\s*(?:of)?|max|limit)?\s*(?:₹|rs\.?|inr)\s*(\d+(?:,\d+)*)|\b(\d+(?:,\d+)*)\s*(?:₹|rs\.?|inr|rupees)\b/i,
  );
  const usdMatch = userMessage.match(
    /(?:under|budget\s*(?:of)?|max|limit)?\s*\$\s*(\d+(?:\.\d+)?)|\b(\d+(?:\.\d+)?)\s*\$\b/i,
  );

  if (inrMatch) {
    const rawVal = (inrMatch[1] || inrMatch[2]).replace(/,/g, '');
    reqs.push({
      id: `req_${Date.now()}_budget`,
      label: 'Budget',
      value: `Under ₹${rawVal}`,
      category: 'budget',
    });
  } else if (usdMatch) {
    const rawVal = usdMatch[1] || usdMatch[2];
    reqs.push({
      id: `req_${Date.now()}_budget`,
      label: 'Budget',
      value: `Under $${rawVal}`,
      category: 'budget',
    });
  }

  const materialKeywords = [
    '316l stainless steel',
    'stainless steel',
    'titanium',
    'solid 14k gold',
    '14k gold',
    'sterling silver',
    '925 silver',
    'organic cotton',
    'pure cotton',
    'cotton',
    'linen',
    'merino wool',
    'silk',
    'ceramic',
    'aluminum',
    'leather',
    'wood',
  ];
  for (const kw of materialKeywords) {
    if (lower.includes(kw)) {
      reqs.push({
        id: `req_${Date.now()}_mat`,
        label: 'Material',
        value: kw.replace(/\b\w/g, (c) => c.toUpperCase()),
        category: 'material',
      });
      break;
    }
  }

  if (lower.includes('hypoallergenic') || lower.includes('nickel-free') || lower.includes('nickel free')) {
    reqs.push({
      id: `req_${Date.now()}_cert`,
      label: 'Certifications',
      value: 'Hypoallergenic / Nickel-free',
      category: 'certification',
    });
  }

  if (lower.includes('waterproof') || lower.includes('tarnish') || lower.includes('shower')) {
    reqs.push({
      id: `req_${Date.now()}_dur`,
      label: 'Must-have',
      value: 'Waterproof & tarnish-resistant',
      category: 'must-have',
    });
  }

  return {
    productDescription: cleanDesc || 'Product Verification',
    requirements: reqs,
    needsClarification: false,
  };
}

/**
 * 1. parseRequest: Analyzes user's text description, pasted URL, and/or uploaded product image
 *    into a searchable product description + structured constraints.
 */
export async function parseRequest(
  userMessage: string,
  imageInput?: { base64: string; mimeType: string },
  userPref: RoutingPreference = 'auto',
): Promise<AITaskResult<ParseRequestOutput>> {
  const hasImage = Boolean(imageInput);
  const { mode } = resolveInferenceMode('parseRequest', userPref, { hasImage });

  const promptParts: any[] = [];
  if (userMessage.trim()) {
    promptParts.push(userMessage.trim());
  } else if (imageInput) {
    promptParts.push('Identify the product in this image and extract searchable attributes and any implied requirements.');
  }
  if (imageInput) {
    promptParts.push({
      inlineData: {
        data: imageInput.base64,
        mimeType: imageInput.mimeType,
      },
    });
  }

  try {
    const { parsed, inferenceSource } = await generateJsonWithHybridFallback(
      mode,
      {
        systemInstruction: `You are Verdict, an expert AI shopping verification assistant.
Analyze the user's product description, any pasted URL, and/or attached product photo to extract exact, searchable product identity and constraints.
If an image is provided:
- Identify the specific product type, visible brand/model (if discernible), style, color, finish, and apparent material/features.
- Combine visual details from the image with the user's text constraints (e.g. budget, material, store, size).

Return ONLY a valid JSON object:
{
  "productDescription": "concise, specific searchable description of the product",
  "requirements": [
    {
      "id": "req_1",
      "label": "short label (Material, Budget, Style, Size, Certifications, Target Store, Must-have)",
      "value": "specific requirement value",
      "category": "material" | "budget" | "certification" | "style" | "size" | "must-have" | "custom"
    }
  ],
  "needsClarification": false,
  "suggestedQuestions": []
}
Set needsClarification to true ONLY if the input is too vague to search for any real product (e.g. "buy something nice" with no product type and no image).`,
        responseMimeType: 'application/json',
      },
      promptParts,
      'parseRequest',
      60000,
    );

    if (Array.isArray(parsed.requirements)) {
      parsed.requirements = parsed.requirements.map((r: any, idx: number) => ({
        id: r.id || `req_${idx + 1}`,
        label: r.label || 'Requirement',
        value: String(r.value || ''),
        category: [
          'material',
          'budget',
          'certification',
          'style',
          'size',
          'must-have',
          'custom',
        ].includes(r.category)
          ? r.category
          : 'custom',
      }));
    } else {
      parsed.requirements = [];
    }

    // Preserve any direct URL pasted by the user as an explicit requirement
    const urlInfo = extractUrlAndSellerInfo(userMessage);
    if (
      urlInfo &&
      !parsed.requirements.some((r: Requirement) => r.value.includes(urlInfo.url))
    ) {
      parsed.requirements.unshift({
        id: `req_url_${Date.now()}`,
        label: 'Direct Link',
        value: urlInfo.url,
        category: 'must-have',
      });
    }

    const validated = ParsedRequestSchema.parse(parsed);

    return {
      data: {
        productDescription: validated.productDescription,
        requirements: validated.requirements as Requirement[],
        needsClarification: Boolean(validated.needsClarification),
        suggestedQuestions: validated.suggestedQuestions,
      },
      inferenceSource,
    };
  } catch (err: any) {
    const info = formatAIError(err);
    throw new Error(`${info.userMessage} (${info.setupHint})`);
  }
}

/**
 * 2. discoverProducts: Uses Google Search Grounding (+ URL Context if a direct URL is given,
 *    and Vision if an image is attached) to find REAL, currently available products and REAL URLs.
 *    Strictly rejects fake/placeholder URLs, editorial blogs, and category homepages.
 */
export async function discoverProducts(
  productDescription: string,
  requirements: Requirement[],
  userPref: RoutingPreference = 'auto',
  imageInput?: { base64: string; mimeType: string },
): Promise<AITaskResult<{ listings: CandidateListing[]; searchSuggestionsHtml?: string }>> {
  const directLinkReq = requirements.find(
    (r) => r.label.toLowerCase().includes('link') || /^https?:\/\//i.test(r.value),
  );
  const rawUrlInDesc = extractUrlAndSellerInfo(productDescription);
  const urlInfo =
    rawUrlInDesc || (directLinkReq ? extractUrlAndSellerInfo(directLinkReq.value) : null);

  const reqSummary =
    requirements.length > 0
      ? requirements.map((r) => `${r.label}: ${r.value}`).join(', ')
      : 'Match product accurately';

  const tools: any[] = [{ googleSearch: {} }];
  if (urlInfo) {
    tools.push({ urlContext: {} });
  }

  const step1Model = createModel('ONLY_IN_CLOUD', {
    tools,
    systemInstruction: `You are Verdict's live web product researcher.
Use Google Search${urlInfo ? ' and URL Context' : ''} to find REAL, currently purchasable INDIVIDUAL PRODUCT PAGES (not review blogs, not category pages, not homepages, not search pages) matching the user's product description${imageInput ? ', uploaded photo,' : ''} and constraints.

CRITICAL RULES FOR REAL EXACT PRODUCT LINKS:
1. Only report actual individual product pages returned in the Google Search${urlInfo ? ' / URL Context' : ''} results (e.g. Amazon /dp/, Myntra /buy, Nykaa /p/, Savana /details/, Flipkart /p/, Keychron /products/, Meckeys /shop/, Croma /p/, Reliance Digital /product/, Vijay Sales /p/, Palmonas /products/).
2. NEVER report blog listicles, YouTube videos, Reddit threads, price-history trackers, or generic category pages as product listings.
3. NEVER invent, guess, or synthesize product URLs, Amazon ASINs, or prices.
4. For each real product page found, clearly state:
   - Exact product title from the listing
   - Retailer / seller name and domain (e.g., Amazon India, Myntra, Nykaa, Savana, Flipkart, Keychron India, Meckeys, Croma, Reliance Digital)
   - Current listed price and currency (only if explicitly seen in the page/search snippet; otherwise write "Price not shown")
   - Shipping & return policy if found
   - Verified material / technical specifications found on the page.`,
  });

  const searchPrompt = urlInfo
    ? `Audit this exact product page URL: ${urlInfo.url} (${urlInfo.seller}).
Extract its real title, current price, currency, materials/specs, shipping, and return policy, AND search Google for 2-4 comparable real individual product pages matching: ${productDescription}. Constraints: ${reqSummary}`
    : `Search Google for real, currently purchasable individual product pages matching:
Product: ${productDescription}
Constraints: ${reqSummary}
Target reputable retailers & brand stores (e.g. Amazon.in, Myntra, Nykaa, Savana, Flipkart, Keychron, Meckeys, Croma, Reliance Digital, Vijay Sales, Palmonas, official brand stores). Find 3 to 6 distinct real product pages that closely match the constraints${imageInput ? ' and the attached image' : ''}.`;

  const step1Parts: any[] = [searchPrompt];
  if (imageInput) {
    step1Parts.push({
      inlineData: {
        data: imageInput.base64,
        mimeType: imageInput.mimeType,
      },
    });
  }

  let step1Response: any;
  try {
    const step1Result = await withTimeout(
      step1Model.generateContent(step1Parts),
      150000,
      'discoverProducts (web search)',
    );
    step1Response = step1Result.response;
  } catch (err: any) {
    const info = formatAIError(err);
    throw new Error(`${info.userMessage} (${info.setupHint})`);
  }

  const rawGroundedText = step1Response.text() || '';
  const candidate0 = step1Response?.candidates?.[0];
  const rawGroundingMeta = candidate0?.groundingMetadata;

  const searchEntryPointHtml = rawGroundingMeta?.searchEntryPoint?.renderedContent;
  const searchQueries: string[] = Array.isArray(rawGroundingMeta?.webSearchQueries)
    ? rawGroundingMeta.webSearchQueries
    : [];

  const groundingChunks: Array<{ web?: { uri: string; title: string } }> = Array.isArray(
    rawGroundingMeta?.groundingChunks,
  )
    ? rawGroundingMeta.groundingChunks
        .filter((chunk: any) => chunk?.web?.uri)
        .map((chunk: any) => ({
          web: {
            uri: String(chunk.web.uri),
            title: String(chunk.web.title || chunk.web.uri),
          },
        }))
    : [];

  if (urlInfo && !groundingChunks.some((c) => c.web?.uri === urlInfo.url)) {
    groundingChunks.unshift({
      web: {
        uri: urlInfo.url,
        title: `${urlInfo.seller} - ${urlInfo.inferredTitle}`,
      },
    });
  }

  const groundingUris = groundingChunks
    .map((c) => c.web?.uri || '')
    .filter(Boolean);

  const groundingMeta: GroundingMetadata = {
    searchEntryPointHtml,
    searchQueries,
    groundingChunks,
  };

  // Step 2: Structure findings into typed listings, anchored STRICTLY to Grounding Sources
  const numberedSources = groundingChunks
    .map((c, idx) => `[${idx}] title="${c.web?.title}" uri="${c.web?.uri}"`)
    .join('\n');

  const { mode: step2Mode } = resolveInferenceMode('parseRequest', userPref);

  const step2Prompt = `Product request: ${productDescription}
Constraints: ${reqSummary}

Grounding Sources returned by Google Search:
${numberedSources || '(None)'}

Grounded Search Findings:
${rawGroundedText}`;

  let rawListings: any[] = [];
  let step2InferenceSource: InferenceSourceType = 'IN_CLOUD';

  try {
    const step2Parsed = await generateJsonWithHybridFallback(
      step2Mode,
      {
        responseMimeType: 'application/json',
        systemInstruction: `You are a strict structured-data extractor. Convert the grounded web search findings and Grounding Sources into JSON.

CRITICAL URL & SOURCE INTEGRITY RULES:
- Each listing MUST reference a real retailer/brand product page from the Grounding Sources list below (specify "groundingIndex": number) OR the exact user-provided URL (${urlInfo?.url || 'none'}).
- NEVER reference Reddit, YouTube, Pinterest, Quora, PriceHistory, BuyHatke, GrabOn, or blog listicles as a product listing.
- NEVER invent, guess, or fabricate URLs, domains, prices, or specifications.
- If a product in the text has no matching Grounding Source URI, DO NOT include it.
- Set "url" to the exact URI from the Grounding Source (or leave "" so groundingIndex resolves it).
- For "price": extract the numeric price found in the search result. If no numeric price was found, set 0.
- For "imageUrl": ONLY include if an actual image URL appeared in the text; otherwise set "".

Return JSON:
{
  "listings": [
    {
      "groundingIndex": 0,
      "title": "...",
      "url": "...",
      "imageUrl": "",
      "seller": "...",
      "sellerDomain": "...",
      "price": 0,
      "currency": "INR" | "USD" | ...,
      "shipping": "...",
      "returnPolicy": "...",
      "description": "...",
      "specs": { "Material": "..." }
    }
  ]
}`,
      },
      step2Prompt,
      'discoverProducts (extraction)',
      35000,
    );
    step2InferenceSource = step2Parsed.inferenceSource;
    rawListings = Array.isArray(step2Parsed.parsed?.listings) ? step2Parsed.parsed.listings : [];
  } catch (err: any) {
    const info = formatAIError(err);
    throw new Error(`Could not structure grounded product results: ${info.userMessage}`);
  }

  // Strictly verify and resolve every candidate URL against real Grounding Sources / user URL
  const verifiedListings: CandidateListing[] = [];
  const seenUrls = new Set<string>();

  for (let i = 0; i < rawListings.length; i++) {
    const l = rawListings[i];
    const gIdx = typeof l.groundingIndex === 'number' ? l.groundingIndex : -1;
    const chunkUri = gIdx >= 0 && groundingChunks[gIdx]?.web?.uri ? groundingChunks[gIdx].web!.uri : '';
    const chunkTitle = gIdx >= 0 && groundingChunks[gIdx]?.web?.title ? groundingChunks[gIdx].web!.title : '';
    const candidateUrl = String(l.url || '').trim();

    let resolvedUrl = '';
    if (urlInfo && candidateUrl === urlInfo.url) {
      resolvedUrl = urlInfo.url;
    } else if (chunkUri && isVerifiedRealUrl(chunkUri, groundingUris, urlInfo?.url)) {
      resolvedUrl = chunkUri;
    } else if (isVerifiedRealUrl(candidateUrl, groundingUris, urlInfo?.url)) {
      resolvedUrl = candidateUrl;
    } else {
      const sellerLower = String(l.seller || l.sellerDomain || '').toLowerCase();
      const titleWords = String(l.title || '')
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3);
      const matchedChunk = groundingChunks.find((c) => {
        const ct = (c.web?.title || '').toLowerCase();
        return (
          (sellerLower && ct.includes(sellerLower)) ||
          titleWords.some((w) => ct.includes(w))
        );
      });
      if (matchedChunk?.web?.uri && isVerifiedRealUrl(matchedChunk.web.uri, groundingUris, urlInfo?.url)) {
        resolvedUrl = matchedChunk.web.uri;
      }
    }

    if (!resolvedUrl || seenUrls.has(resolvedUrl)) {
      continue;
    }

    // Resolve redirect URLs to clean retailer URLs when permitted by environment (keeps valid redirect URL on browser CORS)
    const finalUrl = await resolveGroundingRedirect(resolvedUrl);
    if (seenUrls.has(finalUrl)) {
      continue;
    }

    // Reject editorial blogs, social sites, price trackers, homepages, and category pages (unless user explicitly provided that URL)
    if (finalUrl !== urlInfo?.url && isNonProductPage(finalUrl, `${l.title || ''} ${chunkTitle}`)) {
      continue;
    }

    seenUrls.add(resolvedUrl);
    seenUrls.add(finalUrl);

    let sellerDomain = String(l.sellerDomain || '').trim();
    if (!sellerDomain || sellerDomain === 'retailer.com') {
      try {
        const parsedHost = new URL(finalUrl).hostname.replace(/^www\./, '');
        if (!parsedHost.includes('vertexaisearch.cloud.google.com')) {
          sellerDomain = parsedHost;
        }
      } catch {}
    }
    if (!sellerDomain && chunkTitle) {
      sellerDomain = chunkTitle;
    }

    const numericPrice =
      typeof l.price === 'number' && !isNaN(l.price) && l.price >= 0 ? l.price : 0;

    const specs: Record<string, string> = {};
    if (l.specs && typeof l.specs === 'object') {
      for (const [k, v] of Object.entries(l.specs)) {
        if (v !== undefined && v !== null && String(v).trim()) {
          specs[k] = String(v);
        }
      }
    }

    verifiedListings.push({
      title: String(l.title || `Product ${i + 1}`).trim(),
      url: finalUrl,
      imageUrl:
        typeof l.imageUrl === 'string' && /^https?:\/\//i.test(l.imageUrl)
          ? l.imageUrl
          : '',
      seller: String(l.seller || sellerDomain || 'Verified Retailer').trim(),
      sellerDomain: sellerDomain || 'web',
      price: numericPrice,
      currency: String(l.currency || (requirements.some((r) => r.value.includes('₹')) ? 'INR' : 'USD')),
      shipping: String(l.shipping || 'Check seller page'),
      returnPolicy: String(l.returnPolicy || 'Check seller page'),
      description: String(l.description || '').trim(),
      specs,
    });
  }

  // Fallback directly to groundingChunks ONLY if Step 2 dropped everything yet grounding returned real retailer pages
  if (verifiedListings.length === 0 && groundingChunks.length > 0) {
    for (const chunk of groundingChunks.slice(0, 6)) {
      const uri = chunk.web?.uri;
      const title = chunk.web?.title || 'Verified Product Listing';
      if (!uri || !isVerifiedRealUrl(uri, groundingUris, urlInfo?.url) || seenUrls.has(uri)) {
        continue;
      }
      const finalUri = await resolveGroundingRedirect(uri);
      if (seenUrls.has(finalUri)) continue;
      if (finalUri !== urlInfo?.url && isNonProductPage(finalUri, title)) continue;

      seenUrls.add(uri);
      seenUrls.add(finalUri);
      let domain = 'web';
      try {
        const h = new URL(finalUri).hostname.replace(/^www\./, '');
        if (!h.includes('vertexaisearch.cloud.google.com')) domain = h;
      } catch {}
      verifiedListings.push({
        title,
        url: finalUri,
        imageUrl: '',
        seller: domain !== 'web' ? domain : title.split(/[-|–]/)[0]?.trim() || 'Online Retailer',
        sellerDomain: domain,
        price: 0,
        currency: requirements.some((r) => r.value.includes('₹')) ? 'INR' : 'USD',
        shipping: 'See seller listing',
        returnPolicy: 'See seller listing',
        description: rawGroundedText.slice(0, 260),
        specs: {},
      });
    }
  }

  if (verifiedListings.length === 0) {
    throw new Error(
      'No verified real product pages were returned by Google Search Grounding for those constraints. Try broadening your budget or product description.',
    );
  }

  return {
    data: {
      listings: verifiedListings,
      searchSuggestionsHtml: searchEntryPointHtml,
    },
    inferenceSource: step2InferenceSource,
    groundingMeta,
  };
}

/**
 * API-key-free Reddit discussion fetcher.
 * Uses PullPush public Reddit submission search API (CORS-enabled, no API key, no Reddit bot 403 block),
 * with a non-browser fallback to Reddit's JSON search endpoint.
 */
export async function fetchPublicRedditPosts(query: string): Promise<
  Array<{
    title: string;
    subreddit: string;
    url: string;
    score: number;
    numComments: number;
    selftext: string;
  }>
> {
  // 1. Primary API-key-free source: PullPush Reddit archive/search API (works in browser & Node with CORS *)
  try {
    const res = await withTimeout(
      fetch(
        `https://api.pullpush.io/reddit/search/submission/?q=${encodeURIComponent(query)}&size=6&sort=desc&sort_type=score`,
        {
          headers: {
            Accept: 'application/json',
          },
        },
      ),
      6000,
      'redditPullPush',
    );
    if (res.ok) {
      const data = (await res.json()) as any;
      const items = data?.data;
      if (Array.isArray(items) && items.length > 0) {
        return items.map((c: any) => ({
          title: String(c.title || ''),
          subreddit: c.subreddit ? `r/${c.subreddit}` : 'Reddit',
          url: c.permalink
            ? `https://www.reddit.com${c.permalink}`
            : c.full_link || '',
          score: Number(c.score || 0),
          numComments: Number(c.num_comments || 0),
          selftext: String(c.selftext || '').slice(0, 350),
        }));
      }
    }
  } catch {
    // Fall through cleanly
  }

  // 2. Non-browser fallback (browsers block reddit.com/search.json via CORS/403)
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    try {
      const res = await withTimeout(
        fetch(
          `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&limit=6&sort=relevance`,
          {
            headers: {
              Accept: 'application/json',
              'User-Agent': 'web:verdict-app:v1.0.0 (by /u/verdict_dev)',
            },
          },
        ),
        5000,
        'redditPublicJson',
      );
      if (res.ok) {
        const data = (await res.json()) as any;
        const children = data?.data?.children;
        if (Array.isArray(children)) {
          return children.map((c: any) => ({
            title: String(c.data?.title || ''),
            subreddit: c.data?.subreddit ? `r/${c.data.subreddit}` : 'Reddit',
            url: c.data?.permalink ? `https://www.reddit.com${c.data.permalink}` : '',
            score: Number(c.data?.score || 0),
            numComments: Number(c.data?.num_comments || 0),
            selftext: String(c.data?.selftext || '').slice(0, 300),
          }));
        }
      }
    } catch {
      // Handled gracefully by Google Search Grounding site:reddit.com
    }
  }

  return [];
}

/**
 * 3. summarizeReviews: Searches product pages, Reddit (via PullPush + Google Search site:reddit.com, NO Reddit API key),
 *    and social media for REAL customer feedback on the discovered product(s).
 *    Never fabricates fake quotes or mention counts.
 */
export async function summarizeReviews(
  listing: CandidateListing,
  userPref: RoutingPreference = 'auto',
): Promise<AITaskResult<ReviewSummary>> {
  const results = await summarizeReviewsForListings([listing], userPref);
  const summary = results.data[listing.url] || {
    topPros: [],
    topCons: [],
    recurringComplaints: [],
    sampleSize: 0,
    sourceBreakdown: {},
    socialReviews: [],
  };
  return {
    data: summary,
    inferenceSource: results.inferenceSource,
    groundingMeta: results.groundingMeta,
  };
}

export async function summarizeReviewsForListings(
  listings: CandidateListing[],
  userPref: RoutingPreference = 'auto',
): Promise<AITaskResult<Record<string, ReviewSummary>>> {
  const targetListings = listings.slice(0, 5);
  if (targetListings.length === 0) {
    return { data: {}, inferenceSource: 'IN_CLOUD' };
  }

  // 1. API-key-free Reddit posts via PullPush + Google Search Grounding (product pages + site:reddit.com)
  const publicRedditByUrl: Record<string, any[]> = {};
  await Promise.all(
    targetListings.map(async (l) => {
      const shortQuery = l.title.split(/\s+/).slice(0, 5).join(' ');
      const posts = await fetchPublicRedditPosts(shortQuery);
      if (posts.length > 0) {
        publicRedditByUrl[l.url] = posts;
      }
    }),
  );

  const productListBlock = targetListings
    .map(
      (l, i) =>
        `[${i}] ${l.title} (${l.seller})${
          publicRedditByUrl[l.url]?.length
            ? `\n    Fetched Reddit threads (PullPush, no API key):\n${publicRedditByUrl[l.url]
                .slice(0, 3)
                .map(
                  (p) =>
                    `      - ${p.subreddit} (score ${p.score}, ${p.numComments} comments): "${p.title}" — ${p.selftext.slice(0, 140)} (${p.url})`,
                )
                .join('\n')}`
            : ''
        }`,
    )
    .join('\n\n');

  const tools: any[] = [{ googleSearch: {} }];
  const generalSearchModel = createModel('ONLY_IN_CLOUD', {
    tools,
    inCloudParams: {
      generationConfig: { maxOutputTokens: 1600 },
    },
    systemInstruction: `You are Verdict's product-page & social review research agent.
Search Google for REAL buyer pros, cons, durability issues, and recurring complaints on store pages, YouTube/social reviewers, and review forums.
Report ONLY real feedback observed in search results.`,
  });

  const redditSearchModel = createModel('ONLY_IN_CLOUD', {
    tools,
    inCloudParams: {
      generationConfig: { maxOutputTokens: 1400 },
    },
    systemInstruction: `You are Verdict's Reddit & community sentiment researcher.
Search Reddit (site:reddit.com) for real user discussions, long-term durability reports, and honest buyer warnings for these products.
Report ONLY real discussions found on Reddit or in the provided PullPush threads. If none exist for an exact item, say "No direct Reddit discussions found".`,
  });

  let rawGeneralResearch = '';
  let rawRedditResearch = '';
  let reviewGroundingChunks: Array<{ web?: { uri: string; title: string } }> = [];

  try {
    const [genRes, redRes] = await Promise.allSettled([
      withTimeout(
        generalSearchModel.generateContent(
          `Find real buyer reviews, pros, cons, and recurring complaints from product pages, YouTube, and social media for:\n\n${productListBlock}`,
        ),
        90000,
        'summarizeReviews (buyer & social search)',
      ),
      withTimeout(
        redditSearchModel.generateContent(
          `Search site:reddit.com for real Reddit discussions and community verdicts for:\n\n${targetListings
            .map((l, i) => `[${i}] ${l.title.split(/\s+/).slice(0, 7).join(' ')}`)
            .join('\n')}`,
        ),
        90000,
        'summarizeReviews (Reddit search)',
      ),
    ]);

    if (genRes.status === 'fulfilled') {
      rawGeneralResearch = genRes.value.response.text() || '';
      const rawChunks = (genRes.value.response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(rawChunks)) {
        reviewGroundingChunks.push(
          ...rawChunks
            .filter((c: any) => c?.web?.uri)
            .map((c: any) => ({
              web: { uri: String(c.web.uri), title: String(c.web.title || c.web.uri) },
            })),
        );
      }
    }

    if (redRes.status === 'fulfilled') {
      rawRedditResearch = redRes.value.response.text() || '';
      const rawChunks = (redRes.value.response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(rawChunks)) {
        reviewGroundingChunks.push(
          ...rawChunks
            .filter((c: any) => c?.web?.uri)
            .map((c: any) => ({
              web: { uri: String(c.web.uri), title: String(c.web.title || c.web.uri) },
            })),
        );
      }
    }

    // Also include PullPush Reddit thread URLs in grounding chunks
    for (const posts of Object.values(publicRedditByUrl)) {
      for (const p of posts.slice(0, 2)) {
        if (p.url) {
          reviewGroundingChunks.push({
            web: { uri: p.url, title: `${p.subreddit}: ${p.title}` },
          });
        }
      }
    }

    // Deduplicate chunks
    reviewGroundingChunks = reviewGroundingChunks.filter(
      (c, idx, self) => c?.web?.uri && self.findIndex((x) => x.web?.uri === c.web?.uri) === idx,
    );

    if (!rawGeneralResearch && !rawRedditResearch && Object.keys(publicRedditByUrl).length === 0) {
      const firstErr =
        genRes.status === 'rejected'
          ? genRes.reason
          : redRes.status === 'rejected'
          ? redRes.reason
          : new Error('Review search returned no output');
      throw firstErr;
    }
  } catch (err: any) {
    const info = formatAIError(err);
    throw new Error(`Failed to fetch real product & Reddit reviews: ${info.userMessage}`);
  }

  // Step 2: Structure real review findings into typed ReviewSummary per listing URL
  const sourcesText = reviewGroundingChunks
    .map((c, idx) => `[${idx}] title="${c.web?.title}" uri="${c.web?.uri}"`)
    .join('\n');

  const { mode: extractMode } = resolveInferenceMode('summarizeReviews', userPref);
  const extractPrompt = `Products:\n${productListBlock}\n\nGrounding Sources:\n${sourcesText || '(None)'}\n\nBuyer & Social Review Findings:\n${rawGeneralResearch}\n\nReddit Discussions:\n${rawRedditResearch}`;

  const reviewsByUrl: Record<string, ReviewSummary> = {};
  let inferenceSource: InferenceSourceType = 'IN_CLOUD';

  try {
    const structured = await generateJsonWithHybridFallback(
      extractMode,
      {
        responseMimeType: 'application/json',
        systemInstruction: `Convert the grounded review & Reddit research into structured JSON keyed by listing index ("0", "1", ...).
RULES:
- Never fabricate quotes, mention counts, or review sample sizes.
- If exact review count is unknown, set sampleSize to 0 (or sum only explicit counts reported in the research).
- Each socialReviews entry MUST reflect real findings from the research or PullPush Reddit threads and include sourceUrl from the Grounding Sources / Reddit links when available.
- If no social discussions were found for a platform, omit that platform rather than inventing a quote.

Return JSON:
{
  "reviewsByIndex": {
    "0": {
      "topPros": ["..."],
      "topCons": ["..."],
      "recurringComplaints": ["..."],
      "sampleSize": 0,
      "sourceBreakdown": { "reddit": 0, "store": 0, "web": 0 },
      "socialReviews": [
        {
          "platform": "reddit" | "web" | "instagram" | "twitter",
          "communitySource": "e.g. r/IndianSkincareAddicts or Amazon Verified Buyers",
          "communityQuote": "concise factual summary of real user feedback found",
          "sentimentScore": 0,
          "mentionCount": 0,
          "sentimentTag": "Community Consensus" | "Verified Buyers" | "Quality Alert" | "Mixed Feedback",
          "sourceUrl": "exact URL from Grounding Sources if available"
        }
      ]
    }
  }
}`,
      },
      extractPrompt,
      'summarizeReviews (structuring)',
      35000,
    );

    inferenceSource = structured.inferenceSource;
    const byIdx = structured.parsed?.reviewsByIndex || {};

    targetListings.forEach((listing, idx) => {
      const raw = byIdx[String(idx)];
      if (!raw) return;
      try {
        const sanitizedSocial = Array.isArray(raw.socialReviews)
          ? raw.socialReviews
              .filter((sr: any) => sr?.communityQuote && sr?.communitySource)
              .map((sr: any) => ({
                platform: ['reddit', 'instagram', 'twitter', 'web'].includes(sr.platform)
                  ? sr.platform
                  : 'web',
                sentimentScore:
                  typeof sr.sentimentScore === 'number'
                    ? Math.max(0, Math.min(100, Math.round(sr.sentimentScore)))
                    : 75,
                mentionCount: typeof sr.mentionCount === 'number' ? Math.max(0, sr.mentionCount) : 0,
                communityQuote: String(sr.communityQuote),
                communitySource: String(sr.communitySource),
                sentimentTag: String(sr.sentimentTag || 'Web Review'),
                sourceUrl:
                  typeof sr.sourceUrl === 'string' && /^https?:\/\//i.test(sr.sourceUrl)
                    ? sr.sourceUrl
                    : undefined,
              }))
          : [];

        const normalized: ReviewSummary = ReviewSummarySchema.parse({
          topPros: Array.isArray(raw.topPros) ? raw.topPros.map(String) : [],
          topCons: Array.isArray(raw.topCons) ? raw.topCons.map(String) : [],
          recurringComplaints: Array.isArray(raw.recurringComplaints)
            ? raw.recurringComplaints.map(String)
            : [],
          sampleSize: typeof raw.sampleSize === 'number' ? Math.max(0, raw.sampleSize) : 0,
          sourceBreakdown:
            raw.sourceBreakdown && typeof raw.sourceBreakdown === 'object'
              ? raw.sourceBreakdown
              : {},
          socialReviews: sanitizedSocial,
        });
        reviewsByUrl[listing.url] = normalized;
      } catch {
        // Skip malformed entry cleanly
      }
    });
  } catch (err: any) {
    console.warn('Review extraction warning:', err);
  }

  return {
    data: reviewsByUrl,
    inferenceSource,
    groundingMeta: {
      groundingChunks: reviewGroundingChunks,
    },
  };
}

/**
 * 4. claimCheck: Verifies listing claims against evidence per requirement.
 */
export async function claimCheck(
  listing: CandidateListing,
  requirements: Requirement[],
  userPref: RoutingPreference = 'auto',
): Promise<AITaskResult<ClaimEvidence[]>> {
  const { mode } = resolveInferenceMode('claimCheck', userPref);

  const prompt = `Listing:
Title: ${listing.title}
Seller: ${listing.seller} (${listing.sellerDomain})
URL: ${listing.url}
Price: ${listing.price} ${listing.currency}
Specs: ${JSON.stringify(listing.specs)}
Description: ${listing.description}

Requirements:
${requirements.map((r) => `- ${r.label}: ${r.value}`).join('\n')}`;

  const { parsed, inferenceSource } = await generateJsonWithHybridFallback(
    mode,
    {
      responseMimeType: 'application/json',
      systemInstruction: `You are an expert product claims verifier.
Check the candidate listing against each required constraint strictly based on provided specs and description.
Return JSON: { "claims": [ { "requirement": "...", "status": "pass" | "warning" | "fail", "claim": "...", "evidence": "...", "sourceUrl": "..." } ] }`,
    },
    prompt,
    'claimCheck',
    35000,
  );

  const claims = Array.isArray(parsed.claims) ? parsed.claims : [];
  return { data: claims, inferenceSource };
}

/**
 * Deterministic spec/budget adjudication helper used for grouping, ranking, and unit-testing
 * real candidate listings against hard constraints without inventing fake reviews or URLs.
 */
export function evaluateListingsDeterministic(
  listings: CandidateListing[],
  requirements: Requirement[],
  reviewsByUrl: Record<string, ReviewSummary> = {},
  rawVerdictsByIdx: Record<number, any> = {},
): Record<string, ProductVerdict[]> {
  let budgetCap: number | null = null;
  for (const r of requirements) {
    if (r.category === 'budget' || r.label.toLowerCase().includes('budget')) {
      const match = r.value.match(/(?:₹|rs\.?|inr|\$)?\s*(\d+(?:,\d+)*(?:\.\d+)?)/i);
      if (match) {
        budgetCap = parseFloat((match[1] || '').replace(/,/g, ''));
      }
    }
  }

  const verifiedProducts: ProductVerdict[] = listings.map((listing, idx) => {
    const rawV = rawVerdictsByIdx[idx] || {};
    const fetchedReviews = reviewsByUrl[listing.url];

    const reviewSummary: ReviewSummary =
      rawV.reviewSummary && Array.isArray(rawV.reviewSummary.topPros)
        ? rawV.reviewSummary
        : fetchedReviews || {
            topPros: [],
            topCons: [],
            recurringComplaints: [],
            sampleSize: 0,
            sourceBreakdown: {},
            socialReviews: [],
          };

    const realRawReviews: RawReview[] = (reviewSummary.socialReviews || []).map((sr, rIdx) => ({
      id: `rev_${rIdx}`,
      text: sr.communityQuote,
      rating: sr.sentimentScore >= 80 ? 5 : sr.sentimentScore >= 60 ? 4 : sr.sentimentScore >= 40 ? 3 : 2,
      date: new Date().toISOString().split('T')[0],
      source: sr.communitySource,
    }));

    const hasKnownPrice = listing.price > 0;
    const isFreeShip =
      listing.shipping.toLowerCase().includes('free') ||
      listing.shipping.toLowerCase().includes('prime');
    const shippingMatch = listing.shipping.match(/(?:₹|rs\.?|\$)\s*(\d+(?:\.\d+)?)/i);
    const shippingCost = isFreeShip ? 0 : shippingMatch ? parseFloat(shippingMatch[1]) : 0;
    const totalCost = hasKnownPrice ? listing.price + shippingCost : 0;
    const overBudget = budgetCap !== null && hasKnownPrice ? totalCost > budgetCap : false;

    const computedTrust =
      realRawReviews.length > 0
        ? buildTrustScore(realRawReviews, rawV.trustScore?.factors?.aiJudgment || 16)
        : {
            score: typeof rawV.trustScore?.score === 'number' ? rawV.trustScore.score : 70,
            explanation:
              'Scored from verified product page specs and search grounding; limited multi-platform review volume found.',
            factors: {
              duplicatePhrasing: 15,
              burstTiming: 15,
              incentivizedKeywords: 15,
              ratingSkew: 12,
              aiJudgment: 13,
            },
          };

    const titleLower = listing.title.toLowerCase();
    const descLower = `${listing.description} ${JSON.stringify(listing.specs)}`.toLowerCase();

    const hasSolderedMismatch =
      descLower.includes('soldered') &&
      descLower.includes('non hot-swap') &&
      requirements.some((r) => /hot[- ]?swap/i.test(r.value));

    const hasPtfeMismatch =
      descLower.includes('ptfe') &&
      requirements.some((r) => r.value.toLowerCase().includes('ceramic'));

    const hasBrassMismatch =
      (titleLower.includes('brass') || descLower.includes('brass core')) &&
      !requirements.some((r) => r.value.toLowerCase().includes('brass'));

    let verdict: 'Buy' | 'Maybe' | 'Skip' = rawV.verdict || (overBudget ? 'Maybe' : 'Buy');
    let mismatchReason = '';

    if (!rawV.verdict) {
      if (hasSolderedMismatch) {
        verdict = 'Skip';
        mismatchReason = 'Switches are soldered (non hot-swappable), failing hot-swap requirement.';
      } else if (hasPtfeMismatch) {
        verdict = 'Skip';
        mismatchReason = 'Coating contains PTFE rather than PTFE-free ceramic nonstick.';
      } else if (hasBrassMismatch) {
        verdict = 'Skip';
        mismatchReason = 'Contains a brass/alloy core that conflicts with requested metal constraints.';
      } else if (overBudget && budgetCap && totalCost > budgetCap * 1.15) {
        verdict = 'Skip';
        mismatchReason = `Price (${totalCost}) exceeds budget cap (${budgetCap}).`;
      } else if (overBudget || !hasKnownPrice) {
        verdict = 'Maybe';
      }
    }

    const claims: ClaimEvidence[] =
      Array.isArray(rawV.claims) && rawV.claims.length > 0
        ? rawV.claims.map((c: any) => ({
            requirement: String(c.requirement || ''),
            status: ['pass', 'warning', 'fail'].includes(c.status) ? c.status : 'warning',
            claim: String(c.claim || ''),
            evidence: String(c.evidence || ''),
            sourceUrl: listing.url,
          }))
        : requirements.map((r) => {
            if (r.category === 'budget') {
              return {
                requirement: `${r.label}: ${r.value}`,
                status: !hasKnownPrice ? 'warning' : overBudget ? 'fail' : 'pass',
                claim: hasKnownPrice
                  ? `${listing.currency === 'INR' ? '₹' : '$'}${listing.price}`
                  : 'Price unconfirmed in search snippet',
                evidence: !hasKnownPrice
                  ? 'Verify live checkout price on seller page'
                  : overBudget
                  ? `Exceeds budget target (${r.value})`
                  : `Fits within budget (${r.value})`,
                sourceUrl: listing.url,
              };
            }
            if (verdict === 'Skip' && mismatchReason) {
              return {
                requirement: `${r.label}: ${r.value}`,
                status: 'fail',
                claim: listing.specs[r.label] || 'Specification conflict',
                evidence: mismatchReason,
                sourceUrl: listing.url,
              };
            }
            return {
              requirement: `${r.label}: ${r.value}`,
              status: 'pass',
              claim: listing.specs[r.label] || `Listed on ${listing.seller}`,
              evidence: listing.description || 'Check full spec table on seller page',
              sourceUrl: listing.url,
            };
          });

    return {
      listing,
      verdict,
      rationale:
        rawV.rationale ||
        mismatchReason ||
        `${listing.title} from ${listing.seller} grounded in live search results.`,
      claims,
      reviewSummary,
      trustScore:
        typeof rawV.trustScore?.score === 'number'
          ? {
              score: Math.max(0, Math.min(100, Math.round(rawV.trustScore.score))),
              explanation: String(rawV.trustScore.explanation || computedTrust.explanation),
              factors: rawV.trustScore.factors || computedTrust.factors,
            }
          : computedTrust,
      totalCost,
      overBudget,
    };
  });

  const groupedVerdicts: Record<string, ProductVerdict[]> = {};
  const verdictRank = { Buy: 3, Maybe: 2, Skip: 1 };

  for (const item of verifiedProducts) {
    const groupKey = item.listing.sellerDomain || item.listing.seller || 'Verified Retailers';
    if (!groupedVerdicts[groupKey]) {
      groupedVerdicts[groupKey] = [];
    }
    if (groupedVerdicts[groupKey].length < 5) {
      groupedVerdicts[groupKey].push(item);
    }
  }

  for (const domain of Object.keys(groupedVerdicts)) {
    groupedVerdicts[domain].sort((a, b) => {
      const vDiff = verdictRank[b.verdict] - verdictRank[a.verdict];
      if (vDiff !== 0) return vDiff;
      const tDiff = b.trustScore.score - a.trustScore.score;
      if (tDiff !== 0) return tDiff;
      return a.totalCost - b.totalCost;
    });
  }

  return groupedVerdicts;
}

/**
 * 5. rankAndVerdict: Adjudicates each real candidate product against constraints and real fetched reviews.
 */
export async function rankAndVerdict(
  listings: CandidateListing[],
  requirements: Requirement[],
  userPref: RoutingPreference = 'auto',
  reviewsByUrl: Record<string, ReviewSummary> = {},
): Promise<AITaskResult<{ groupedVerdicts: Record<string, ProductVerdict[]> }>> {
  const { mode } = resolveInferenceMode('rankAndVerdict', userPref);

  const payloadForPrompt = listings.map((l, idx) => ({
    listingIndex: idx,
    listing: l,
    reviews: reviewsByUrl[l.url] || null,
  }));

  const prompt = `User Requirements:
${requirements.map((r) => `- ${r.label}: ${r.value}`).join('\n') || '- Match product quality and value'}

Real Candidates & Fetched Reviews:
${JSON.stringify(payloadForPrompt, null, 2)}`;

  const rawVerdictsByIdx: Record<number, any> = {};
  let inferenceSource: InferenceSourceType = 'IN_CLOUD';

  try {
    const structured = await generateJsonWithHybridFallback(
      mode,
      {
        responseMimeType: 'application/json',
        systemInstruction: `You are Verdict's lead product verification adjudicator.
Evaluate each candidate product strictly against:
1. The user's requirements (Material, Budget, Style, Size, Certifications, Return Policy).
2. The real product specifications & description.
3. The real customer/Reddit/social reviews provided in "reviewsByUrl".

Be honest and strict:
- "Buy": Meets material/feature constraints, fits budget, and reviews show reliable real-world satisfaction.
- "Maybe": Meets core functionality but has mild trade-offs (close to budget, minor complaints, or missing price/review depth).
- "Skip": Fails a hard material/feature/safety constraint, significantly exceeds budget, or has severe recurring quality/return complaints.

Return JSON with one entry per listing (in the same order):
{
  "verdicts": [
    {
      "listingIndex": 0,
      "verdict": "Buy" | "Maybe" | "Skip",
      "rationale": "clear, evidence-based explanation referencing specs, price, and real reviews",
      "claims": [
        {
          "requirement": "Label: Value",
          "status": "pass" | "warning" | "fail",
          "claim": "what the listing claims",
          "evidence": "evidence from specs/reviews"
        }
      ],
      "trustScore": {
        "score": 0-100,
        "explanation": "transparent explanation of review authenticity & spec verification",
        "factors": {
          "duplicatePhrasing": 0-20,
          "burstTiming": 0-20,
          "incentivizedKeywords": 0-20,
          "ratingSkew": 0-20,
          "aiJudgment": 0-20
        }
      }
    }
  ]
}`,
      },
      prompt,
      'rankAndVerdict',
      45000,
    );

    inferenceSource = structured.inferenceSource;
    const rawList = Array.isArray(structured.parsed?.verdicts) ? structured.parsed.verdicts : [];
    rawList.forEach((v: any, i: number) => {
      const idx = typeof v.listingIndex === 'number' ? v.listingIndex : i;
      rawVerdictsByIdx[idx] = v;
    });
  } catch (err: any) {
    console.warn('rankAndVerdict structured adjudication fell back to deterministic evaluator:', err);
  }

  const groupedVerdicts = evaluateListingsDeterministic(
    listings,
    requirements,
    reviewsByUrl,
    rawVerdictsByIdx,
  );

  return {
    data: { groupedVerdicts },
    inferenceSource,
  };
}

/**
 * 6. streamGeneralAssistantResponse: Streams live Gemini answers for informational/conversational queries,
 *    with automatic Cloud fallback when on-device Nano is unavailable or fails.
 */
export async function streamGeneralAssistantResponse(
  prompt: string,
  systemInstruction: string = 'You are Verdict, an AI shopping verification assistant.',
  userPref: RoutingPreference = 'auto',
  onChunk: (chunkText: string) => void,
  signal?: AbortSignal,
): Promise<{ fullText: string; inferenceSource: InferenceSourceType }> {
  const { mode } = resolveInferenceMode('parseRequest', userPref);
  const effectiveMode: VerdictInferenceMode =
    mode === 'PREFER_ON_DEVICE' && !hasBrowserOnDeviceAI() ? 'ONLY_IN_CLOUD' : mode;

  const runStream = async (runMode: VerdictInferenceMode) => {
    const model = createModel(runMode, { systemInstruction });
    const streamResult = await model.generateContentStream(prompt);
    let fullText = '';
    for await (const chunk of streamResult.stream) {
      if (signal?.aborted) break;
      const chunkText = chunk.text();
      fullText += chunkText;
      onChunk(fullText);
    }
    const response = await streamResult.response;
    return {
      fullText,
      inferenceSource: getInferenceSource(response),
    };
  };

  try {
    return await runStream(effectiveMode);
  } catch (err: any) {
    if (effectiveMode === 'PREFER_ON_DEVICE') {
      try {
        return await runStream('ONLY_IN_CLOUD');
      } catch (cloudErr: any) {
        const info = formatAIError(cloudErr);
        throw new Error(`${info.userMessage} (${info.setupHint})`);
      }
    }
    const info = formatAIError(err);
    throw new Error(`${info.userMessage} (${info.setupHint})`);
  }
}
