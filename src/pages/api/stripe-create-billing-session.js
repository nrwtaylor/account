const requireAuth = require("./_require-auth.js");
const { getUser } = require("./_db.js");
const stripe = require('./_stripe.js');
import {accountUrl} from '../../server/env';

export default requireAuth(async (req, res) => {
  const body = req.body;
  const user = req.user;

  try {
    const { stripeCustomerId } = await getUser(user.uid);

    // Create a billing portal session
    const session = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: `${accountUrl()}${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH || "/account"}/settings/billing`,
    });

    // Return success response
    res.send({ status: "success", data: session });
  } catch (error) {
    console.error('billing portal session failed', {code:error.code||'stripe_error'});

    // Return error response
    res.send({ status: "error", code: error.code, message: error.message });
  }
});
