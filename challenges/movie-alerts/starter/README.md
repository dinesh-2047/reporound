# Movie Release Alerts

Mira follows two actors in the same film. Its premiere sent her two alerts, and her unread badge includes other viewers’ messages. Repair delivery and inbox updates.

Start in `index.js` to trace a sample request into `src/inbox.js`. The server previews a fresh sample on GET /. POST a JSON body to / to try a different input. The checks call the service directly, so keep its exported functions and return shapes intact.

```json
{
  "inbox": [],
  "follows": [
    [
      "mira",
      "a"
    ],
    [
      "mira",
      "b"
    ],
    [
      "leo",
      "a"
    ]
  ],
  "movie": {
    "id": "f",
    "cast": [
      "a",
      "b"
    ]
  },
  "viewer": "mira"
}
```

## Behavior

1. release(inbox, follows, movie) returns the updated inbox. A follow is [user, actor]. Append one {user, movie: movie.id, read: false} per matching viewer, in first matching follow order.
2. Match any actor in movie.cast. Skip existing user and movie pairs, including read alerts. Preserve prior rows and their order.
3. unread(inbox, user) counts only that viewer’s unread rows. markRead(inbox, user, movie) returns the inbox with only that pair marked read.
4. Use exact string IDs. Do not mutate input arrays or rows. Unknown viewers and movies are valid no-ops.

Use Run tests or `npm test`. In `test-cases.json`, use `m` to access the service exports. Custom cases are ungraded.

This is an independent RepoRound exercise inspired by public Amazon assessment reports.
