# React Infinite Product Search

A React storefront shows the wrong products when shoppers type quickly. Repair the controller consumed by the TypeScript view.

1. Debounce searches by wait milliseconds. Skip repeated queries and cancel timers on dispose.
2. Ignore older responses after switching queries or disposing.
3. Load numbered pages starting at 1. Append items, reset on a new query and ignore more before the first page or while busy.
4. Emit loading and final states with items, loading and error. Surface fetch failures.

Edit src/search.js. Run npm test to check behavior and npm start for a preview.

