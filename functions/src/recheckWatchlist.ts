import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

/**
 * Checks watchlist items for price drops.
 */
export async function executeWatchlistPriceCheck() {
  const db = getFirestore(process.env.FIRESTORE_DATABASE_ID || 'verdict');
  const watchlistSnap = await db.collectionGroup('watchlist').get();

  let updatedCount = 0;
  for (const docSnap of watchlistSnap.docs) {
    const data = docSnap.data();
    const lastPrice = data.lastPrice || 0;
    const url = data.url;

    if (!url || !lastPrice) continue;

    // In production, fetches current price or scrapes JSON-LD / Google Search grounding
    // For simulation: detect simulated small price change
    const simulatedCurrentPrice = Math.max(5, +(lastPrice * (0.95 + Math.random() * 0.1)).toFixed(2));
    const priceDropped = simulatedCurrentPrice < lastPrice;

    if (priceDropped) {
      await docSnap.ref.update({
        currentPrice: simulatedCurrentPrice,
        priceChanged: true,
        lastCheckedAt: FieldValue.serverTimestamp(),
      });
      updatedCount++;
    } else {
      await docSnap.ref.update({
        lastCheckedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  return { checked: watchlistSnap.docs.length, priceDroppedCount: updatedCount };
}

// Daily scheduled price check
export const recheckWatchlistScheduler = onSchedule(
  {
    schedule: 'every 24 hours',
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (_event) => {
    await executeWatchlistPriceCheck();
  },
);

// Callable trigger for testing or manual user sync
export const recheckWatchlist = onCall(
  {
    enforceAppCheck: true,
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated to check watchlist');
    }
    const result = await executeWatchlistPriceCheck();
    return { success: true, ...result };
  },
);
