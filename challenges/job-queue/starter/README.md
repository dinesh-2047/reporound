# Mini Job Queue

A background export service floods an upstream API during busy periods. Implement scheduling, cancellation and bounded retries.

1. Run jobs concurrently with at most limit active tasks, treating zero as one. Resolve run() to an object keyed by job ID.
2. Retry rejected or thrown work up to retries additional times. Store "failed" on exhaustion.
3. Start higher priority jobs first, preserving insertion order for ties.
4. Cancel pending jobs by ID, returning true only when removed. Empty runs return an empty object.

Edit src/queue.js. Run npm test to check behavior and npm start for a preview.

