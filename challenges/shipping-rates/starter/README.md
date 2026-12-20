# Shipping rate calculator

Checkout calls shipping(grams, method) in src/shipping.js. A 500 g package currently costs 650 cents instead of 500. Fix the calculation while keeping the exported function and existing rates.

The first 500 g is included. Each additional 500 g or part thereof costs 150 cents. Standard costs 500 cents and express costs 900. Reject invalid inputs with zero.

Use npm test for public checks and npm start for an example HTTP response.
