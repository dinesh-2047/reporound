# Missing Ticket Comments

Support agents see a success response after posting a comment, but the next page load loses it. Editing a comment can also change one on a different ticket. Repair the comment service.

Start in `index.js` to trace a sample request into `src/comments.js`. The server previews a fresh sample on GET /. POST a JSON body to / to try a different input. The checks call the service directly, so keep its exported functions and return shapes intact.

```json
{
  "rows": [],
  "request": {
    "action": "POST",
    "ticket": "A",
    "id": "1",
    "author": "jo",
    "text": "First"
  }
}
```

## Behavior

1. comment(rows, request) returns {status, rows}. Each row has ticket, id, author and text. The request adds action, either POST or PATCH. IDs and authors are non-empty strings.
2. Trim text first. Return 400 for missing, non-string or blank text. On POST append the cleaned row and return 201. An existing (ticket, id) returns 409.
3. On PATCH return 404 when the pair is missing or 403 when the author does not match. Otherwise replace only the text, keep the row in place and return 200.
4. Return the original data on errors. Never mutate input rows or the request. The caller persists the returned rows for the next request.

Use Run tests or `npm test`. In `test-cases.json`, use `m` to access the service exports. Custom cases are ungraded.

This is an independent RepoRound exercise inspired by public Amazon assessment reports.
