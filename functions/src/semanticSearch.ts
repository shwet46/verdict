import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { generateGeminiEmbedding } from './embedText';

export const semanticSearch = onCall(
  {
    enforceAppCheck: true,
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated to run semantic search');
    }

    const query = request.data?.query;
    if (!query || typeof query !== 'string') {
      throw new HttpsError('invalid-argument', 'Query string is required');
    }

    const type = request.data?.type || 'chats'; // 'chats' or 'items'
    const limitCount = Math.min(20, Math.max(1, request.data?.limit || 10));
    const uid = request.auth.uid;
    const db = getFirestore(process.env.FIRESTORE_DATABASE_ID || 'verdict');

    // 1. Generate 768d query embedding
    const queryVector = await generateGeminiEmbedding(query);

    // 2. Perform vector search scoped strictly to the authenticated user
    try {
      let collRef;
      if (type === 'chats') {
        collRef = db.collection('users').doc(uid).collection('chats');
      } else {
        // Search items across user boards
        collRef = db.collectionGroup('items').where('uid', '==', uid);
      }

      // Check if findNearest is available in this firestore version
      const vectorValue = FieldValue.vector(queryVector);
      if (typeof (collRef as any).findNearest === 'function') {
        const snap = await (collRef as any)
          .findNearest('embedding', vectorValue, {
            limit: limitCount,
            distanceMeasure: 'COSINE',
          })
          .get();

        const results = snap.docs.map((docSnap: any) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));

        return { results, source: 'vector_search' };
      }
    } catch (err) {
      console.warn('Firestore findNearest vector query fallback:', err);
    }

    // 3. Resilient fallback: keyword text match on title & requirements
    const fallbackSnap = await db
      .collection('users')
      .doc(uid)
      .collection('chats')
      .orderBy('updatedAt', 'desc')
      .limit(30)
      .get();

    const queryLower = query.toLowerCase();
    const matched = fallbackSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((chat: any) => {
        const titleMatch = chat.title?.toLowerCase().includes(queryLower);
        const reqMatch = (chat.requirements || []).some((r: any) =>
          r.value?.toLowerCase().includes(queryLower) || r.label?.toLowerCase().includes(queryLower),
        );
        return titleMatch || reqMatch;
      })
      .slice(0, limitCount);

    return { results: matched, source: 'keyword_fallback' };
  },
);
