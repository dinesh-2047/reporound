# Inventory Reservation System

Two buyers can reserve the final seat at the same time. Repair a short-lived reservation service with an injectable clock.

1. Reserve positive integer units up to available stock, returning a boolean. Reject nonpositive TTL values.
2. Concurrent requests must never oversell. Identical active retries succeed once without charging twice. Conflicting retries fail.
3. Expire reservations at their deadline in milliseconds using now(). Allow reuse after expiry.
4. Release returns true once for an active ID. Restore stock once.

Edit src/inventory.js. Run npm test to check behavior and npm start for a preview.

