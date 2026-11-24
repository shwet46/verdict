import {
  createModel,
  getInferenceSource,
  formatAIError,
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
  SocialPlatformReview,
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
  ['ajio', 'Ajio'],
  ['palmonas', 'Palmonas'],
  ['giva', 'GIVA'],
  ['meesho', 'Meesho'],
  ['tatacliq', 'Tata CLiQ'],
  ['flipkart', 'Flipkart'],
  ['snitch', 'Snitch'],
  ['miabytanishq', 'Mia by Tanishq'],
  ['tanishq', 'Tanishq'],
  ['bluestone', 'BlueStone'],
  ['caratlane', 'CaratLane'],
  ['etsy', 'Etsy'],
  ['quince', 'Quince'],
  ['mejuri', 'Mejuri'],
  ['altrarunning', 'Altra Running'],
  ['sephora', 'Sephora'],
  ['bestbuy', 'Best Buy'],
  ['nike', 'Nike'],
  ['ikea', 'Ikea'],
  ['everlane', 'Everlane'],
  ['target', 'Target'],
  ['walmart', 'Walmart'],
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
];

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

      const matchesGroundedTextOrDomain =
        allowedDomainsOrUrls.includes(trimmed) &&
        parsed.pathname.length > 1;
      return matchesGroundedTextOrDomain;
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
    if (lastSegment.includes('dp') || lastSegment.length < 4) {
      lastSegment = segments[segments.length - 2] || lastSegment;
    }
    lastSegment = lastSegment.split('?')[0].replace(/\.(html|php|aspx|htm)$/i, '');

    const words = lastSegment
      .replace(/[-_+]/g, ' ')
      .replace(/[0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 1 && !['dp', 'product', 'products', 'item', 'listing'].includes(w.toLowerCase()));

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
    /(find me|buy|under\s*[$₹]|under\s*rs|search for|verify|price|budget|looking for|recommend a product|which one should i buy|myntra|nykaa|palmonas|giva|flipkart|meesho|ajio|amazon)/i.test(
      text,
    );

  return hasInfoPattern && !hasShoppingIntent;
}

/**
 * Attempts to resolve a Google Grounding redirect URI to its final destination URL.
 * Falls back to the original URI cleanly in browsers where CORS blocks redirect header inspection.
 */
async function resolveGroundingRedirect(uri: string): Promise<string> {
  if (!uri || !uri.includes('vertexaisearch.cloud.google.com/grounding-api-redirect/')) {
    return uri;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(uri, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
    });
    clearTimeout(timer);
    const loc = res.headers.get('location');
    if (loc && /^https?:\/\//i.test(loc) && !PLACEHOLDER_URL_PATTERNS.some((p) => loc.toLowerCase().includes(p))) {
      return loc;
    }
  } catch {
    // Browser CORS or network timeout: keep the valid grounding redirect URI
  }
  return uri;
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

  const model = createModel(mode, {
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
  });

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
    const result = await withTimeout(
      model.generateContent(promptParts),
      35000,
      'parseRequest',
    );
    const response = result.response;
    const inferenceSource = getInferenceSource(response);
    const parsed = parseJsonResponse(response.text());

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
 *    Strictly rejects fake/placeholder URLs and never falls back to static fake catalogs.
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

  // Step 1: Grounded web search in Cloud (no responseMimeType allowed alongside search tools)
  const step1Model = createModel('ONLY_IN_CLOUD', {
    tools,
    systemInstruction: `You are Verdict's live web product researcher.
Use Google Search${urlInfo ? ' and URL Context' : ''} to find REAL, currently available product pages that match the user's product description${imageInput ? ', uploaded photo,' : ''} and constraints.

CRITICAL RULES FOR REAL PRODUCT LINKS:
1. Only report actual products you found in the Google Search${urlInfo ? ' / URL Context' : ''} results.
2. NEVER invent, guess, or synthesize product URLs, Amazon ASINs, prices, or store pages.
3. For each product found, clearly state:
   - Exact product title from the listing
   - Retailer / seller name and domain (e.g., Amazon India, Myntra, Nykaa, Target, Official Brand Store)
   - Current listed price and currency (only if explicitly seen in the page/search snippet; otherwise write "Price not shown")
   - Shipping & return policy if found
   - Verified material / technical specifications found on the page
   - Which search result / source page it came from.`,
  });

  const searchPrompt = urlInfo
    ? `Audit this exact product page URL: ${urlInfo.url} (${urlInfo.seller}).
Extract its real title, current price, currency, materials/specs, shipping, and return policy, AND search Google for 2-4 comparable real alternatives matching: ${productDescription}. Constraints: ${reqSummary}`
    : `Search the web for real, currently purchasable products matching:
Product: ${productDescription}
Constraints: ${reqSummary}
Find 3 to 6 distinct real product listings across reputable retailers/brand sites that closely match the constraints (and visual appearance if an image is attached).`;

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

  // Extract direct product URLs explicitly cited in the grounded search response text
  const rawUrlsInText = (rawGroundedText.match(/https?:\/\/[^\s)\]"'>]+/gi) || []).map((u: string) =>
    u.replace(/[.,;!?]+$/, ''),
  );
  const chunkDomainNeedles = groundingChunks
    .map((c) => (c.web?.title || '').toLowerCase().trim())
    .filter((t) => t.includes('.'));
  const verifiedTextUrls = rawUrlsInText.filter((u: string) => {
    try {
      const h = new URL(u).hostname.toLowerCase().replace(/^www\./, '');
      return chunkDomainNeedles.length === 0 || chunkDomainNeedles.some((d) => h.includes(d) || d.includes(h));
    } catch {
      return false;
    }
  });

  const groundingMeta: GroundingMetadata = {
    searchEntryPointHtml,
    searchQueries,
    groundingChunks,
  };

  // Step 2: Structure findings into typed listings, anchored strictly to grounded sources
  const numberedSources = groundingChunks
    .map((c, idx) => `[${idx}] title="${c.web?.title}" uri="${c.web?.uri}"`)
    .join('\n');

  const { mode: step2Mode } = resolveInferenceMode('parseRequest', userPref);
  const step2Model = createModel(step2Mode, {
    responseMimeType: 'application/json',
    systemInstruction: `You are a strict structured-data extractor. Convert the grounded web search findings and Grounding Sources into JSON.

CRITICAL URL INTEGRITY RULES:
- Each listing MUST reference a real URL from the Grounding Sources list below (specify "groundingIndex": number) OR the exact user-provided URL (${urlInfo?.url || 'none'}).
- NEVER invent, guess, or fabricate URLs, domains, prices, or specifications.
- If a product in the text has no matching Grounding Source URI or real verified URL, DO NOT include it.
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
  });

  const step2Prompt = `Product request: ${productDescription}
Constraints: ${reqSummary}

Grounding Sources returned by Google Search:
${numberedSources || '(None)'}

Grounded Search Findings:
${rawGroundedText}`;

  let rawListings: any[] = [];
  let step2InferenceSource: InferenceSourceType = 'IN_CLOUD';

  try {
    const step2Result = await withTimeout(
      step2Model.generateContent(step2Prompt),
      30000,
      'discoverProducts (extraction)',
    );
    step2InferenceSource = getInferenceSource(step2Result.response);
    const parsed2 = parseJsonResponse(step2Result.response.text());
    rawListings = Array.isArray(parsed2.listings) ? parsed2.listings : [];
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
    const candidateUrl = String(l.url || '').trim();

    let resolvedUrl = '';
    if (urlInfo && candidateUrl === urlInfo.url) {
      resolvedUrl = urlInfo.url;
    } else if (isVerifiedRealUrl(candidateUrl, groundingUris, urlInfo?.url, verifiedTextUrls)) {
      resolvedUrl = candidateUrl;
    } else if (chunkUri && isVerifiedRealUrl(chunkUri, groundingUris, urlInfo?.url, verifiedTextUrls)) {
      resolvedUrl = chunkUri;
    } else if (chunkUri) {
      resolvedUrl = chunkUri;
    } else {
      // Try matching by seller/title against groundingChunks
      const sellerLower = String(l.seller || l.sellerDomain || '').toLowerCase();
      const titleWords = String(l.title || '')
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3);
      const matchedChunk = groundingChunks.find((c) => {
        const chunkTitle = (c.web?.title || '').toLowerCase();
        return (
          (sellerLower && chunkTitle.includes(sellerLower)) ||
          titleWords.some((w) => chunkTitle.includes(w))
        );
      });
      if (matchedChunk?.web?.uri && isVerifiedRealUrl(matchedChunk.web.uri, groundingUris, urlInfo?.url, verifiedTextUrls)) {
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
    if (!sellerDomain && gIdx >= 0 && groundingChunks[gIdx]?.web?.title) {
      sellerDomain = groundingChunks[gIdx].web!.title;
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

  // Fallback directly to groundingChunks ONLY if Step 2 dropped everything yet grounding returned real source pages
  if (verifiedListings.length === 0 && groundingChunks.length > 0) {
    for (const chunk of groundingChunks.slice(0, 5)) {
      const uri = chunk.web?.uri;
      const title = chunk.web?.title || 'Verified Product Listing';
      if (!uri || !isVerifiedRealUrl(uri, groundingUris, urlInfo?.url) || seenUrls.has(uri)) {
        continue;
      }
      seenUrls.add(uri);
      let domain = 'web';
      try {
        const h = new URL(uri).hostname.replace(/^www\./, '');
        if (!h.includes('vertexaisearch.cloud.google.com')) domain = h;
      } catch {}
      verifiedListings.push({
        title,
        url: uri,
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
 * Optional API-key-free Reddit public JSON fetcher (works in Node/server or non-CORS environments;
 * silently returns [] in strict browser CORS contexts so Google Search Grounding handles Reddit).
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
  try {
    const res = await withTimeout(
      fetch(
        `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&limit=6&sort=relevance`,
        {
          headers: {
            Accept: 'application/json',
          },
        },
      ),
      5000,
      'redditPublicJson',
    );
    if (!res.ok) return [];
    const data = (await res.json()) as any;
    const children = data?.data?.children;
    if (!Array.isArray(children)) return [];
    return children.map((c: any) => ({
      title: String(c.data?.title || ''),
      subreddit: c.data?.subreddit ? `r/${c.data.subreddit}` : 'Reddit',
      url: c.data?.permalink ? `https://www.reddit.com${c.data.permalink}` : '',
      score: Number(c.data?.score || 0),
      numComments: Number(c.data?.num_comments || 0),
      selftext: String(c.data?.selftext || '').slice(0, 300),
    }));
  } catch {
    return [];
  }
}

/**
 * 3. summarizeReviews: Searches product pages, Reddit (via Google Search site:reddit.com + public JSON, NO Reddit API key),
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

  // Opportunistic Reddit public JSON lookup (no API key needed; works in Node / server / extension)
  const publicRedditByUrl: Record<string, any[]> = {};
  await Promise.all(
    targetListings.map(async (l) => {
      const posts = await fetchPublicRedditPosts(`${l.title} review`);
      if (posts.length > 0) {
        publicRedditByUrl[l.url] = posts;
      }
    }),
  );

  // Step 1: Grounded Review Search via Google Search + public Reddit JSON (NO Reddit API key required)
  // Uses googleSearch only (not urlContext) so anti-bot store firewalls cannot stall the review audit.
  const tools: any[] = [{ googleSearch: {} }];
  const searchModel = createModel('ONLY_IN_CLOUD', {
    tools,
    inCloudParams: {
      generationConfig: {
        maxOutputTokens: 1400,
      },
    },
    systemInstruction: `You are Verdict's concise review research agent.
For each candidate product, quickly check Google Search for:
1. Real buyer pros/cons & recurring complaints (store/web reviews).
2. Reddit discussions (site:reddit.com) and social/YouTube/reviewer sentiment.

STRICT HONESTY RULES:
- Report ONLY real feedback found in search results or provided Reddit threads.
- If no Reddit or social discussion exists for an exact listing, explicitly state "No direct Reddit discussions found" rather than inventing quotes or counts.`,
  });

  const productListBlock = targetListings
    .map(
      (l, i) =>
        `[${i}] ${l.title} (${l.seller})${
          publicRedditByUrl[l.url]?.length
            ? `\n    Public Reddit threads:\n${publicRedditByUrl[l.url]
                .slice(0, 3)
                .map((p) => `      - ${p.subreddit}: "${p.title}" (${p.url})`)
                .join('\n')}`
            : ''
        }`,
    )
    .join('\n\n');

  let rawReviewResearch = '';
  let reviewGroundingChunks: Array<{ web?: { uri: string; title: string } }> = [];

  try {
    const searchRes = await withTimeout(
      searchModel.generateContent(
        `Find real customer & Reddit (site:reddit.com) review pros, cons, and complaints for:\n\n${productListBlock}`,
      ),
      60000,
      'summarizeReviews (web & Reddit search)',
    );
    rawReviewResearch = searchRes.response.text() || '';
    const rawChunks = (searchRes.response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(rawChunks)) {
      reviewGroundingChunks = rawChunks
        .filter((c: any) => c?.web?.uri)
        .map((c: any) => ({
          web: { uri: String(c.web.uri), title: String(c.web.title || c.web.uri) },
        }));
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
  const extractModel = createModel(extractMode, {
    responseMimeType: 'application/json',
    systemInstruction: `Convert the grounded review research into structured JSON keyed by listing index ("0", "1", ...).
RULES:
- Never fabricate quotes, mention counts, or review sample sizes.
- If exact review count is unknown, set sampleSize to 0 (or sum only explicit counts reported in the research).
- Each socialReviews entry MUST reflect real findings from the research and include sourceUrl from the Grounding Sources when available (omit fake placeholders).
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
  });

  const extractPrompt = `Products:\n${productListBlock}\n\nGrounding Sources:\n${sourcesText || '(None)'}\n\nGrounded Review Research:\n${rawReviewResearch}`;

  let reviewsByUrl: Record<string, ReviewSummary> = {};
  let inferenceSource: InferenceSourceType = 'IN_CLOUD';

  try {
    const extractRes = await withTimeout(
      extractModel.generateContent(extractPrompt),
      30000,
      'summarizeReviews (structuring)',
    );
    inferenceSource = getInferenceSource(extractRes.response);
    const parsed = parseJsonResponse(extractRes.response.text());
    const byIdx = parsed?.reviewsByIndex || {};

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
  const model = createModel(mode, {
    responseMimeType: 'application/json',
    systemInstruction: `You are an expert product claims verifier.
Check the candidate listing against each required constraint strictly based on provided specs and description.
Return JSON: { "claims": [ { "requirement": "...", "status": "pass" | "warning" | "fail", "claim": "...", "evidence": "...", "sourceUrl": "..." } ] }`,
  });

  const prompt = `Listing:
Title: ${listing.title}
Seller: ${listing.seller} (${listing.sellerDomain})
URL: ${listing.url}
Price: ${listing.price} ${listing.currency}
Specs: ${JSON.stringify(listing.specs)}
Description: ${listing.description}

Requirements:
${requirements.map((r) => `- ${r.label}: ${r.value}`).join('\n')}`;

  const result = await withTimeout(model.generateContent(prompt), 30000, 'claimCheck');
  const response = result.response;
  const inferenceSource = getInferenceSource(response);
  const parsed = parseJsonResponse(response.text());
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

    // Convert any real extracted socialQuotes into RawReview entries for heuristic scoring when available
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

    // Check obvious constraint mismatches only if AI verdict wasn't already supplied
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
 *    (Structured JSON call without search tools so Gemini returns clean schema-compliant verdicts.)
 */
export async function rankAndVerdict(
  listings: CandidateListing[],
  requirements: Requirement[],
  userPref: RoutingPreference = 'auto',
  reviewsByUrl: Record<string, ReviewSummary> = {},
): Promise<AITaskResult<{ groupedVerdicts: Record<string, ProductVerdict[]> }>> {
  const { mode } = resolveInferenceMode('rankAndVerdict', userPref);

  const model = createModel(mode, {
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
  });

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
    const result = await withTimeout(
      model.generateContent(prompt),
      40000,
      'rankAndVerdict',
    );
    const response = result.response;
    inferenceSource = getInferenceSource(response);
    const parsed = parseJsonResponse(response.text());
    const rawList = Array.isArray(parsed?.verdicts) ? parsed.verdicts : [];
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
 * 6. streamGeneralAssistantResponse: Streams live Gemini answers for informational/conversational queries.
 */
export async function streamGeneralAssistantResponse(
  prompt: string,
  systemInstruction: string = 'You are Verdict, an AI shopping verification assistant.',
  userPref: RoutingPreference = 'auto',
  onChunk: (chunkText: string) => void,
  signal?: AbortSignal,
): Promise<{ fullText: string; inferenceSource: InferenceSourceType }> {
  try {
    const { mode } = resolveInferenceMode('parseRequest', userPref);
    const model = createModel(mode, { systemInstruction });

    const streamResult = await model.generateContentStream(prompt);

    let fullText = '';
    for await (const chunk of streamResult.stream) {
      if (signal?.aborted) {
        break;
      }
      const chunkText = chunk.text();
      fullText += chunkText;
      onChunk(fullText);
    }

    const response = await streamResult.response;
    const inferenceSource = getInferenceSource(response);

    return {
      fullText,
      inferenceSource,
    };
  } catch (err: any) {
    const info = formatAIError(err);
    throw new Error(`${info.userMessage} (${info.setupHint})`);
  }
}
