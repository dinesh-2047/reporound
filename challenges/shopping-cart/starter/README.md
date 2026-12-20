# Broken Shopping Cart

Customers see a different total after updating a basket. Repair the checkout calculations before the weekend sale.

1. Set an existing item quantity by SKU without changing the original cart. Ignore unknown SKUs.
2. Zero removes a line. Ignore negative, fractional and non-finite quantities.
3. Apply a percentage discount between 0 and 100. Clamp out-of-range percentages.
4. Return the subtotal in whole cents after the discount. Round once at the end.

Edit src/cart.js. Run npm test to check behavior and npm start for a preview.

