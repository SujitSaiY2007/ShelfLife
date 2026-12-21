# ShelfLife

A small pantry API that tracks food items and warns you before they expire.

ShelfLife is built requirement by requirement, and every pull request is checked by
[TraceLoop](https://github.com/SujitSaiY2007/TraceLoop), which proves each promise in
`requirements.md` with passing, meaningful tests.

## API

Every request needs an `x-api-key` header. Each key has its own pantry.

| Method | Path | What it does |
|---|---|---|
| `POST` | `/items` | Add an item: `{ "name": "Milk", "quantity": 2, "expiresOn": "2026-12-24" }` |
| `GET` | `/items` | List items with their status: `fresh`, `expiring` or `expired` |
| `GET` | `/items/expiring?days=3` | Items that expire from today to `days` ahead, soonest first |
| `POST` | `/items/:id/use` | Use some up: `{ "amount": 1 }` |
| `DELETE` | `/items/:id` | Remove an item |

## Run it

```bash
npm install
SHELFLIFE_KEYS=home-key:home npm start   # key:pantry pairs, comma-separated
npm test
```

## Promises

The promises ShelfLife keeps are in [requirements.md](requirements.md). Each test
names the promise it proves, and TraceLoop checks every pull request against them.

**Live Promise Map:** https://sujitsaiy2007.github.io/ShelfLife/

## What TraceLoop caught

18 of 18 promises are kept on main, with a mutation score of 95.7%. Getting there was not automatic:

- **PR 3:** ordinary tests passed, but TraceLoop failed the check because 5 touched promises were Weak (mutants in the routing code survived). Stronger tests were pushed and the check passed.
- **PR 5:** TraceLoop failed the check twice (REQ-3.4 and REQ-3.5 Weak), first for an unpinned route method, then for a redundant sort tie-break and an unreachable null check. Both were fixed before merge.
