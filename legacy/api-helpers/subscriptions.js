
const firebaseAdmin = require('./_firebase'); 

const firestore = firebaseAdmin.firestore();
// Need requireAuth
export async function addSubscription(userId, subscriptionData) {

    if (!userId || !subscriptionData) {
        throw new Error("Missing userId or subscriptionData");
        //return res.status(400).json({ error: 'Missing userId or subscriptionData' });
    }

    // Add subscription to Firestore
    const docRef = await firestore.collection("subscriptions").add({
        userId,
        ...subscriptionData,
        createdAt: firebaseAdmin.firestore.FieldValue.serverTimestamp(),
    });
return docRef.id;
}
