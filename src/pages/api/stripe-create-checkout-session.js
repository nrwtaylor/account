const requireAuth = require("./_require-auth.js");
const { getUser, updateUser } = require("./_db.js");
const stripe = require('./_stripe.js');
import {accountUrl} from '../../server/env';


export default requireAuth(async (req, res) => {
  const body = req.body || {};
  const user = req.user;

  const allowedPrices = [process.env.STRIPE_PRICE_STARTER, process.env.STRIPE_PRICE_PRO,process.env.STRIPE_PRICE_BUSINESS].filter(Boolean);
  if (!body.priceId || !allowedPrices.includes(body.priceId)) {
    return res.status(400).json({ status: "error", message: "Price is not configured for Account." });
  }

  try {

    const price = await stripe.prices.retrieve(body.priceId).catch((error) => {
      // If the priceId is invalid, throw an error
      throw { code: 'invalid_price_id', message: `The priceId ${body.priceId} is invalid: ${error.message}` };
    });


    let { email, stripeCustomerId, stripeSubscriptionStatus } = await getUser(user.uid);
    if (["active","trialing"].includes(stripeSubscriptionStatus)) return res.status(409).json({status:"error",message:"Manage your current plan in the billing portal."});

    if (stripeCustomerId) { const current = await stripe.subscriptions.list({ customer: stripeCustomerId, status: 'all', limit: 100 }); if (current.data.some(sub => ['active','trialing'].includes(sub.status))) return res.status(409).json({status:'error',message:'Manage your current plan in the billing portal.'}); }

    // If user is not a customer then create a customer in Stripe
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({ email: email });

      await updateUser(user.uid, {
        stripeCustomerId: customer.id,
      });

      stripeCustomerId = customer.id;
    }

    // Create a checkout session
    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ["card"],
      subscription_data: {
        // Add a trial period for this subscription
        // trial_period_days: 14,
        // Uncomment to add a coupon code from request body
        //coupon: body.coupon
      },
      line_items: [
        {
          price: body.priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      // Uncomment to allow user to enter a promotional code
      //allow_promotion_codes: true,
      // Uncomment if you need address collection
      //billing_address_collection: "required",
      //shipping_address_collection: { allowed_countries: ['US'] },
      success_url: `${accountUrl()}${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH || "/account"}/settings/subscriptions?checkout=success`,
      cancel_url: `${accountUrl()}${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH || "/account"}/settings/subscriptions?checkout=cancelled`,
    });

    // I think the addSubscription goes here. After a successful stripe transaction.
  

    // Return success response
    res.send({ status: "success", data: {...session} });
  } catch (error) {
    console.error('checkout session failed', {code:error.code||'stripe_error'});

    // Return error response
    res.status(502).send({ status: "error", code: error.code, message: "Unable to create checkout session." });
  }
});
