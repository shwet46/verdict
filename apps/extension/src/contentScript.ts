// Verdict Content Script - Product Data Extraction & In-Page Verification Badge

interface ExtractedProduct {
  title: string;
  price?: number;
  currency?: string;
  imageUrl?: string;
  seller: string;
  sellerDomain: string;
  description?: string;
  specs: Record<string, string>;
  reviews: string[];
}

/**
 * Extracts product metadata from JSON-LD, OpenGraph, Microdata, and DOM
 */
function extractProductData(): ExtractedProduct | null {
  const domain = window.location.hostname.replace(/^www\./, '');
  let title = '';
  let price: number | undefined;
  let currency = 'USD';
  let imageUrl = '';
  let description = '';
  const specs: Record<string, string> = {};
  const reviews: string[] = [];

  // 1. Check JSON-LD
  const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of Array.from(jsonLdScripts)) {
    try {
      const data = JSON.parse(script.textContent || '{}');
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        if (item['@type'] === 'Product' || item['@type'] === 'IndividualProduct') {
          title = item.name || title;
          description = item.description || description;
          if (item.image) {
            imageUrl = Array.isArray(item.image) ? item.image[0] : item.image;
          }
          if (item.offers) {
            const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
            price = parseFloat(offer.price || offer.lowPrice);
            currency = offer.priceCurrency || currency;
          }
          if (Array.isArray(item.review)) {
            for (const r of item.review.slice(0, 5)) {
              if (r.reviewBody) reviews.push(r.reviewBody);
            }
          }
        }
      }
    } catch {
      // Continue to DOM fallback
    }
  }

  // 2. OpenGraph / Meta tags fallback
  if (!title) {
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
    title = ogTitle || document.title || '';
  }

  if (!imageUrl) {
    imageUrl = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
  }

  if (!description) {
    description = document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';
  }

  // 3. Fallback price extraction from meta or common selectors
  if (price === undefined) {
    const ogPrice = document.querySelector('meta[property="product:price:amount"]')?.getAttribute('content');
    if (ogPrice) {
      price = parseFloat(ogPrice);
    } else {
      const priceElement = document.querySelector(
        '.price, [data-price], [itemprop="price"], .product-price, #priceblock_ourprice, .a-price .a-offscreen',
      );
      if (priceElement) {
        const text = priceElement.textContent || '';
        const match = text.match(/[\d,.]+/);
        if (match) {
          price = parseFloat(match[0].replace(/,/g, ''));
        }
      }
    }
  }

  // 4. Extract specs from visible spec tables or definition lists
  const specTables = document.querySelectorAll('table, dl, .specifications, #productDetails_techSpec_section_1');
  for (const table of Array.from(specTables).slice(0, 2)) {
    const rows = table.querySelectorAll('tr, .row');
    for (const row of Array.from(rows)) {
      const label = row.querySelector('th, dt, .label')?.textContent?.trim();
      const val = row.querySelector('td, dd, .value')?.textContent?.trim();
      if (label && val && label.length < 40 && val.length < 150) {
        specs[label] = val;
      }
    }
  }

  // 5. Extract visible review quotes
  const reviewElements = document.querySelectorAll('.review-text, [data-hook="review-body"], .user-review');
  for (const el of Array.from(reviewElements).slice(0, 5)) {
    const text = el.textContent?.trim();
    if (text && text.length > 20) {
      reviews.push(text);
    }
  }

  // Check if page looks like a product page
  const isProduct = Boolean(title && (price !== undefined || Object.keys(specs).length > 0 || imageUrl));
  if (!isProduct) return null;

  return {
    title,
    price,
    currency,
    imageUrl,
    seller: domain.split('.')[0].toUpperCase(),
    sellerDomain: domain,
    description: description.slice(0, 300),
    specs,
    reviews,
  };
}

// Inject subtle floating "Check with Verdict" badge
function injectFloatingBadge(product: ExtractedProduct) {
  if (document.getElementById('verdict-floating-badge')) return;

  const badge = document.createElement('div');
  badge.id = 'verdict-floating-badge';
  badge.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 999999;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-radius: 9999px;
    background: #1E1F20;
    color: #E3E3E3;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 20px rgba(0,0,0,0.4);
    border: 1px solid #444746;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  `;

  badge.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="v-g" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#4285F4"/>
          <stop offset="50%" stop-color="#9B72CB"/>
          <stop offset="100%" stop-color="#D96570"/>
        </linearGradient>
      </defs>
      <path d="M24 4L6 12V22C6 33.1 13.68 43.32 24 46C34.32 43.32 42 33.1 42 22V12L24 4Z" stroke="url(#v-g)" stroke-width="3" fill="none"/>
      <path d="M16 24L22 30L34 18" stroke="url(#v-g)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>
    <span>Check with Verdict</span>
  `;

  badge.addEventListener('mouseenter', () => {
    badge.style.transform = 'translateY(-2px)';
    badge.style.boxShadow = '0 6px 24px rgba(66, 133, 244, 0.3)';
  });

  badge.addEventListener('mouseleave', () => {
    badge.style.transform = 'translateY(0)';
    badge.style.boxShadow = '0 4px 20px rgba(0,0,0,0.4)';
  });

  badge.addEventListener('click', () => {
    chrome.runtime.sendMessage({
      action: 'OPEN_VERDICT_SIDE_PANEL',
      product,
    });
  });

  document.body.appendChild(badge);
}

// Auto-detect on load
window.addEventListener('DOMContentLoaded', () => {
  const product = extractProductData();
  if (product) {
    injectFloatingBadge(product);
  }
});

// Also respond to direct inquiries from side panel
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === 'GET_PAGE_PRODUCT') {
    const product = extractProductData();
    sendResponse({ product });
  }
  return true;
});
