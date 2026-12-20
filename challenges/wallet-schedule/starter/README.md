# Recurring Wallet Payments

A billing worker restarted after a weekend outage. It missed some instalments, charged a paused plan and moved an unpaid bill forward. Reconcile the wallet without double charging on retries.

Start in `index.js` to trace a sample request into `src/billing.js`. The server previews a fresh sample on GET /. POST a JSON body to / to try a different input. The checks call the service directly, so keep its exported functions and return shapes intact.

```json
{
  "balance": 160,
  "plans": [
    {
      "id": "a",
      "due": 2,
      "every": 3,
      "cents": 50
    },
    {
      "id": "b",
      "due": 3,
      "every": 2,
      "cents": 30
    }
  ],
  "today": 5
}
```

## Behavior

1. settle(balance, plans, today) returns {balance, plans, charges}. Balance and prices are integer cents. Each plan has a unique string id, due day, positive interval every, positive cents and optional paused flag. Days and intervals are integers.
2. Process all unpaused instalments due on or before today, earliest due first. Break ties by original plan order. Keep the returned plans in input order.
3. For each affordable instalment subtract cents, append {id, day: due, cents} to charges, then advance due by every from its previous value. Catch up multiple periods when needed.
4. Leave unpaid instalments due for retry. Continue with other affordable plans. Never overdraw or change paused plans.
5. Do not mutate the inputs. Calling settle again with the returned balance and plans on the same day must produce an empty charges array.

Use Run tests or `npm test`. In `test-cases.json`, use `m` to access the service exports. Custom cases are ungraded.

This is an independent RepoRound exercise inspired by public Amazon assessment reports.
