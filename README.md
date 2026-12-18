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
