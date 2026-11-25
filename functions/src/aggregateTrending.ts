import { onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

export const TRENDING_CATEGORIES = [
  'Apparel & Fashion',
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
];

export async function seedTrendingData() {
  const db = getFirestore(process.env.FIRESTORE_DATABASE_ID || 'verdict');
  const now = new Date();
  const year = now.getFullYear();
  const weekNumber = Math.ceil(
    ((now.getTime() - new Date(year, 0, 1).getTime()) / 86400000 + new Date(year, 0, 1).getDay() + 1) / 7,
  );
  const weekId = `${year}-W${weekNumber}`;

  const categoryItemsMap: Record<string, any[]> = {
    'Apparel & Fashion': [
      {
        title: 'Metal Detail Shoulder Bag',
        imageUrl: 'https://img101.mfrcdn.com/goods-pic/5875b0249e4f4565a8ccd66622614338_w1440_q90',
        url: 'https://www.savana.com/details/metal-detail-shoulder-bag-2238872',
        seller: 'Savana',
        sellerDomain: 'savana.com',
        price: 1090,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 86,
        category: 'Apparel & Fashion',
        saveCount: 284,
        checkCount: 640,
      },
      {
        title: 'Belted A-Line Dress',
        imageUrl: 'https://img101.mfrcdn.com/goods-pic/1b498931e27f4ec7a8a4e2d61d7bfff1_w1440_q90',
        url: 'https://www.savana.com/details/belted-a-line-dress-2279402',
        seller: 'Savana',
        sellerDomain: 'savana.com',
        price: 1790,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 84,
        category: 'Apparel & Fashion',
        saveCount: 318,
        checkCount: 790,
      },
    ],
    'Jewelry & Accessories': [
      {
        title: 'PALMONAS 18k Gold Plated Contemporary Stainless Steel Hoop Earrings',
        imageUrl: 'https://assets.myntassets.com/h_200,w_200,c_fill,g_auto/h_1440,q_75,w_1080/v1/assets/images/23979928/2023/7/12/bad9c2d5-e466-4317-98ea-ce1f72dfb3b01689140929785PALMONASGold-TonedContemporaryEarCuffEarrings1.jpg',
        url: 'https://www.myntra.com/earrings/palmonas/palmonas-18k-gold-plated-contemporary-stainless-steelhoop-earrings/23979928/buy',
        seller: 'Myntra',
        sellerDomain: 'myntra.com',
        price: 1040,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 90,
        category: 'Jewelry & Accessories',
        saveCount: 412,
        checkCount: 1240,
      },
    ],
    'Sneakers & Footwear': [
      {
        title: "Nike Revolution 7 Men's Road Running Shoes",
        imageUrl: 'https://assets.myntassets.com/h_200,w_200,c_fill,g_auto/h_1440,q_75,w_1080/v1/assets/images/2026/JUNE/15/G8nrKWfZ_9dd538524a444fc181087110727ebe19.jpg',
        url: 'https://www.myntra.com/sports-shoes/nike/nike-revolution-7-mens-road-running-shoes/43102956/buy',
        seller: 'Myntra',
        sellerDomain: 'myntra.com',
        price: 3695,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 89,
        category: 'Sneakers & Footwear',
        saveCount: 520,
        checkCount: 1680,
      },
    ],
    'Skincare & Beauty': [
      {
        title: 'Minimalist SPF 50 PA++++ Multi-Vitamin Sunscreen',
        imageUrl: 'https://images-static.nykaa.com/media/catalog/product/tr:h-800,w-800,cm-pad_resize/3/9/394e9c5MINIM00000027_a.jpg',
        url: 'https://www.nykaa.com/minimalist-multi-vitamin-spf-50-pa-sunscreen-for-complete-sun-protection/p/2812174',
        seller: 'Nykaa',
        sellerDomain: 'nykaa.com',
        price: 359,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 93,
        category: 'Skincare & Beauty',
        saveCount: 890,
        checkCount: 3420,
      },
      {
        title: "Re'equil Ceramide & Hyaluronic Acid Moisturiser",
        imageUrl: 'https://images-static.nykaa.com/media/catalog/product/tr:h-800,w-800,cm-pad_resize/2/d/2d4f6218906063411178_0.jpg',
        url: 'https://www.nykaa.com/re-equil-ceramide-hyaluronic-acid-moisturiser-for-normal-to-dry-skin/p/654494',
        seller: 'Nykaa',
        sellerDomain: 'nykaa.com',
        price: 356,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 94,
        category: 'Skincare & Beauty',
        saveCount: 740,
        checkCount: 2890,
      },
      {
        title: 'The Ordinary Niacinamide 10% + Zinc 1% Serum',
        imageUrl: 'https://images-static.nykaa.com/media/catalog/product/tr:h-800,w-800,cm-pad_resize/8/8/88a48a1THECI00000026_1.jpg',
        url: 'https://www.nykaa.com/the-ordinary-niacinamide-10percent-zinc-1percent/p/15707745',
        seller: 'Nykaa',
        sellerDomain: 'nykaa.com',
        price: 540,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 91,
        category: 'Skincare & Beauty',
        saveCount: 680,
        checkCount: 2450,
      },
    ],
    'Tech & Gadgets': [
      {
        title: 'Sony WH-1000XM5 Wireless ANC Over-Ear Headphones',
        imageUrl: 'https://m.media-amazon.com/images/I/61O3iMlnJIL._SL1500_.jpg',
        url: 'https://www.amazon.in/dp/B09XS7JWHH',
        seller: 'Amazon India',
        sellerDomain: 'amazon.in',
        price: 24989,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 94,
        category: 'Tech & Gadgets',
        saveCount: 645,
        checkCount: 2180,
      },
      {
        title: 'Logitech MX Master 3S Bluetooth Wireless Mouse (Graphite)',
        imageUrl: 'https://m.media-amazon.com/images/I/618IJzC-fFL._SL1500_.jpg',
        url: 'https://www.amazon.in/dp/B0B11LJ69K',
        seller: 'Amazon India',
        sellerDomain: 'amazon.in',
        price: 7995,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 95,
        category: 'Tech & Gadgets',
        saveCount: 530,
        checkCount: 1940,
      },
      {
        title: 'EPOMAKER x AULA F75 75% Gasket Mechanical Keyboard',
        imageUrl: 'https://mks.blr1.cdn.digitaloceanspaces.com/uploads/2024/09/Product-image-removebg-preview.png',
        url: 'https://meckeys.com/shop/keyboard/75-keyboard/epomaker-x-aula-f75/',
        seller: 'Meckeys',
        sellerDomain: 'meckeys.com',
        price: 5950,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 93,
        category: 'Tech & Gadgets',
        saveCount: 475,
        checkCount: 1580,
      },
      {
        title: 'Keychron K2 Wireless Hot-Swappable Mechanical Keyboard',
        imageUrl: '',
        url: 'https://www.keychron.in/products/keychron-k2-wireless-mechanical-keyboard',
        seller: 'Keychron India',
        sellerDomain: 'keychron.in',
        price: 8999,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 91,
        category: 'Tech & Gadgets',
        saveCount: 410,
        checkCount: 1490,
      },
      {
        title: 'Sony WH-1000XM5 Wireless ANC Headphones (Black)',
        imageUrl: 'https://media.tatacroma.com/Croma%20Assets/Entertainment/Headphones%20and%20Earphones/Images/262565_0_cMTz4dVUv.png?updatedAt=1758554204931',
        url: 'https://www.croma.com/sony-wh-1000xm5-bluetooth-headphone-with-mic-auto-noise-cancellation-optimizer-over-ear-black-/p/262565',
        seller: 'Croma',
        sellerDomain: 'croma.com',
        price: 24990,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 92,
        category: 'Tech & Gadgets',
        saveCount: 280,
        checkCount: 940,
      },
      {
        title: 'Sony WH-CH720N Wireless ANC Headphones (Blue)',
        imageUrl: 'https://cdn.jiostore.online/v2/jmd-asp/jdprod/wrkr/products/pictures/item/free/original/sony/493711863/0/B8pHXYYaRL-PpQa-T7UJ-Sony-WH-CH720N-Headphone-493711863-i-1-1200Wx1200H.jpeg',
        url: 'https://www.reliancedigital.in/product/sony-wh-ch720n-over-the-ear-bluetooth-headphone-with-active-noise-cancellation-blue-lglsog',
        seller: 'Reliance Digital',
        sellerDomain: 'reliancedigital.in',
        price: 7990,
        currency: 'INR',
        verdict: 'Buy',
        trustScore: 88,
        category: 'Tech & Gadgets',
        saveCount: 240,
        checkCount: 830,
      },
    ],
  };

  const trendingRef = db.collection('trending').doc(weekId);
  await trendingRef.set({
    weekId,
    updatedAt: FieldValue.serverTimestamp(),
  });

  for (const [cat, items] of Object.entries(categoryItemsMap)) {
    const catRef = trendingRef.collection('categories').doc(cat);
    await catRef.set({
      category: cat,
      items,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  return { weekId, categories: Object.keys(categoryItemsMap) };
}

// Scheduled weekly aggregator
export const aggregateTrendingScheduler = onSchedule(
  {
    schedule: 'every monday 00:00',
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (_event) => {
    await seedTrendingData();
  },
);

// Manual callable trigger for initial seeding or admin refresh
export const aggregateTrending = onCall(
  {
    enforceAppCheck: false,
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (_request) => {
    const result = await seedTrendingData();
    return { success: true, result };
  },
);
