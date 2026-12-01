const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const firebaseAdmin = require('./_firebase'); 

const firestore = firebaseAdmin.firestore();

async function updatePricesInFirestore() {
  const prices = await stripe.prices.list({
    active: true,
    limit: 100, // Adjust based on your needs
  });

  for (const price of prices.data) {
    // Query Firestore for items with this priceId
    const itemsQuerySnapshot = await firestore.collection('items')
      .where('priceId', '==', price.id)
      .get();

    // Update each item with the new price information
    itemsQuerySnapshot.forEach((doc) => {
  

      doc.ref.update({
        subscriptionPrice: price.unit_amount ,
        currency: price.currency,
        // Add any other fields you might want to update
      });
    });
  }
}

export default async (req, res) => {

    const secretToken = req.headers['x-cron-secret'];
    if (!secretToken || secretToken !== process.env.CRON_SECRET) {
      return res.status(403).send('Unauthorized');
    }
  

  try {
    await updatePricesInFirestore();
    res.status(200).send('Prices updated successfully.');
  } catch (error) {
    console.error('price sync failed', {code:error.code||'stripe_error'});
    res.status(500).send('Failed to update prices.');
  }
};
