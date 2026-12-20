# Express Order Management API

Customer support reports duplicate orders after retries. Bring a small shop API back in line with its contract.

1. POST /orders accepts a JSON order with a nonempty string id, sku and positive integer qty. Invalid id or qty returns 400.
2. Only pen is available, up to five units per order. Return 422 for unavailable requests.
3. Return 201 with the created order or 409 for a repeated id. Do not overwrite.
4. GET /orders returns the list. GET /orders/:id returns the saved object or 404.

Edit src/app.js. Run npm test to check behavior and npm start for a preview.

