const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

export default async (req, res) => {
  if (req.method === "GET") {
    try {
      // Step 1: List all products
      const products = await stripe.products.list({
        limit: 100,
        active: true,
      });

//console.log("getStripeProducts products", products);

      // Step 2: For each product, list all prices and identify the default price
      const productDetails = await Promise.all(
        products.data.filter((product)=>{return product?.metadata?.hasOwnProperty('itemId')}).map(async (product) => {
          const prices = await stripe.prices.list({
            product: product.id,
            limit: 100,
          });

//console.log("product", product);

          // Find the default price if it exists
          const defaultPrice = prices.data.find(
            (price) => price.id === product.default_price
          );

//console.log("defaultPrice", defaultPrice);

if (defaultPrice == null) {return false;}

          // Format the default price, if available
          const formattedDefaultPrice = defaultPrice
            ? {
                id: defaultPrice.id,
                unit_amount: defaultPrice.unit_amount,
                currency: defaultPrice.currency,
                recurring: defaultPrice.recurring,
              }
            : null;

          return {
            itemId: product.metadata.itemId,
            // stipeId: product.id,
            // name: product.name,
            // metadata: product.metadata
            priceId: defaultPrice.id,
            defaultPrice: formattedDefaultPrice,
            // Include additional product fields as necessary
          };
        })
      );

      console.log("Product details with default price:", productDetails);

      res.status(200)
      .json({ data:{products: productDetails, ok: "OK" }, error:null});
    } catch (error) {
      console.error('product listing failed', {code:error.code||'stripe_error'});
      res.status(500).json({ error: "Internal Server Error"});
    }
  } else {
    res.setHeader("Allow", ["GET"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
};
