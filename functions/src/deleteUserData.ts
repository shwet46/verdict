import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

export const deleteUserData = onCall(
  {
    enforceAppCheck: true,
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated to delete their account and data');
    }

    const uid = request.auth.uid;
    const db = getFirestore(process.env.FIRESTORE_DATABASE_ID || 'verdict');
    const auth = getAuth();

    try {
      // 1. Delete all subcollections of users/{uid}
      const userRef = db.collection('users').doc(uid);

      // Delete chats and messages
      const chatsSnap = await userRef.collection('chats').get();
      for (const chatDoc of chatsSnap.docs) {
        const msgsSnap = await chatDoc.ref.collection('messages').get();
        for (const msgDoc of msgsSnap.docs) {
          await msgDoc.ref.delete();
        }
        await chatDoc.ref.delete();
      }

      // Delete boards and items
      const boardsSnap = await userRef.collection('boards').get();
      for (const boardDoc of boardsSnap.docs) {
        const itemsSnap = await boardDoc.ref.collection('items').get();
        for (const itemDoc of itemsSnap.docs) {
          await itemDoc.ref.delete();
        }
        await boardDoc.ref.delete();
      }

      // Delete watchlist
      const watchSnap = await userRef.collection('watchlist').get();
      for (const watchDoc of watchSnap.docs) {
        await watchDoc.ref.delete();
      }

      // Delete user root document
      await userRef.delete();

      // 2. Delete Auth record
      await auth.deleteUser(uid);

      return { success: true, message: 'All user data and authentication records permanently deleted.' };
    } catch (err: any) {
      console.error('deleteUserData error:', err);
      throw new HttpsError('internal', `Failed to delete user data: ${err.message}`);
    }
  },
);
