import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

export const TRENDING_CATEGORIES = [
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
  'Home & Furniture',
  'Apparel',
  'Fitness',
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
    'Jewelry & Accessories': [
      {
        title: '316L Surgical Steel Huggie Hoop Earrings',
        imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.amazon.com/dp/B08XYZ1234',
        seller: 'Studex Pro',
        sellerDomain: 'amazon.com',
        price: 24.99,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 92,
        category: 'Jewelry & Accessories',
        saveCount: 342,
        checkCount: 1420,
      },
      {
        title: 'Solid Grade 23 Titanium Minimalist Studs',
        imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.etsy.com/listing/987654321',
        seller: 'LobeCraft Studio',
        sellerDomain: 'etsy.com',
        price: 32.0,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 89,
        category: 'Jewelry & Accessories',
        saveCount: 218,
        checkCount: 980,
      },
    ],
    'Sneakers & Footwear': [
      {
        title: 'Zero-Drop Wide Toe Box Minimalist Daily Trainer',
        imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.altrarunning.com',
        seller: 'Altra Running',
        sellerDomain: 'altrarunning.com',
        price: 139.95,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 94,
        category: 'Sneakers & Footwear',
        saveCount: 512,
        checkCount: 2310,
      },
    ],
    'Skincare & Beauty': [
      {
        title: '5-Ceramide Barrier Repair Cream Fragrance-Free',
        imageUrl: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.sephora.com',
        seller: 'Illiyoon',
        sellerDomain: 'sephora.com',
        price: 18.5,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 96,
        category: 'Skincare & Beauty',
        saveCount: 840,
        checkCount: 3890,
      },
    ],
    'Tech & Gadgets': [
      {
        title: 'ANC Hybrid Wireless Over-Ear Headphones 40h Battery',
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.bestbuy.com',
        seller: 'Soundcore',
        sellerDomain: 'bestbuy.com',
        price: 79.99,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 88,
        category: 'Tech & Gadgets',
        saveCount: 420,
        checkCount: 1750,
      },
    ],
    'Home & Furniture': [
      {
        title: 'Solid Beechwood Ergonomic Desk Stool',
        imageUrl: 'https://images.unsplash.com/photo-1580481077195-c22ae9a3a79d?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.ikea.com',
        seller: 'Nordic Craft',
        sellerDomain: 'ikea.com',
        price: 65.0,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 85,
        category: 'Home & Furniture',
        saveCount: 184,
        checkCount: 620,
      },
    ],
    Apparel: [
      {
        title: 'Heavyweight 100% Organic Cotton Relaxed Tee',
        imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.everlane.com',
        seller: 'Everlane',
        sellerDomain: 'everlane.com',
        price: 38.0,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 90,
        category: 'Apparel',
        saveCount: 290,
        checkCount: 1140,
      },
    ],
    Fitness: [
      {
        title: 'High-Density Non-Slip Natural Tree Rubber Yoga Mat',
        imageUrl: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500&auto=format&fit=crop&q=80',
        url: 'https://www.manduka.com',
        seller: 'Manduka Pro',
        sellerDomain: 'manduka.com',
        price: 98.0,
        currency: 'USD',
        verdict: 'Buy',
        trustScore: 95,
        category: 'Fitness',
        saveCount: 380,
        checkCount: 1540,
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
    enforceAppCheck: false, // Accessible for admin seeding
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (_request) => {
    const result = await seedTrendingData();
    return { success: true, result };
  },
);
