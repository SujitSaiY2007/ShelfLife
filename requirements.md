# ShelfLife requirements

ShelfLife is a small REST API for a household pantry. It stores food items with
their expiry dates and warns before they go off.

Every criterion below is checked by TraceLoop on each pull request. A criterion
counts as kept only when a passing test whose name carries its ID proves it, for
example `test('REQ-2.3 rejects a quantity of 0')`.

Format rules:

- One requirement per `##` heading, one acceptance criterion per bullet.
- Each bullet starts with its ID and follows the EARS pattern ("WHEN …, THE SYSTEM SHALL …").
- Numbers are written as digits and each criterion holds one condition.
- "Today" is the server's current date in UTC. Dates are written YYYY-MM-DD.

## REQ-1 Keep each pantry private
Why: a household's pantry is its own. Nobody should read or change another household's items.

- REQ-1.1 WHEN a request has no `x-api-key` header or an unknown key, THE SYSTEM SHALL respond 401 and change nothing.
- REQ-1.2 WHEN a request uses a valid key, THE SYSTEM SHALL only read and change the items of that key's pantry.
- REQ-1.3 WHEN a request names an item id that belongs to another pantry, THE SYSTEM SHALL respond 404.

## REQ-2 Add and remove items
Why: the pantry list must stay clean, so bad input is refused with a clear reason.

- REQ-2.1 WHEN a valid item with a name, quantity and expiry date is posted, THE SYSTEM SHALL store it and respond 201 with the item and a new id.
- REQ-2.2 WHEN an item name is empty or longer than 60 characters after trimming, THE SYSTEM SHALL respond 400 with "Name must be 1 to 60 characters".
- REQ-2.3 WHEN a quantity is not a whole number from 1 to 99, THE SYSTEM SHALL respond 400 with "Quantity must be a whole number from 1 to 99".
- REQ-2.4 WHEN an expiry date is not a real calendar date in YYYY-MM-DD form, THE SYSTEM SHALL respond 400 with "Expiry date must be a real date (YYYY-MM-DD)".
- REQ-2.5 WHEN an expiry date is more than 1095 days after today, THE SYSTEM SHALL respond 400 with "Expiry date is too far ahead".
- REQ-2.6 WHEN a pantry already holds 200 items, THE SYSTEM SHALL refuse a new item with 409 and "Pantry is full".
- REQ-2.7 WHEN an item is deleted, THE SYSTEM SHALL respond 204 and stop listing it.

## REQ-3 Warn before food expires
Why: the point of ShelfLife is to use food before it goes off.

- REQ-3.1 WHEN an item's expiry date is before today, THE SYSTEM SHALL give it the status "expired".
- REQ-3.2 WHEN an item expires today or within the next 3 days, THE SYSTEM SHALL give it the status "expiring".
- REQ-3.3 WHEN an item expires more than 3 days after today, THE SYSTEM SHALL give it the status "fresh".
- REQ-3.4 WHEN the expiring list is requested with `days` from 0 to 30, THE SYSTEM SHALL list the items that expire from today to that many days ahead, soonest first.
- REQ-3.5 WHEN the expiring list is requested with `days` outside 0 to 30 or not a whole number, THE SYSTEM SHALL respond 400.

## REQ-4 Use up items
Why: the pantry should match what is really on the shelf.

- REQ-4.1 WHEN some of an item is used, THE SYSTEM SHALL lower its quantity by the amount used.
- REQ-4.2 WHEN the amount used equals the quantity left, THE SYSTEM SHALL remove the item.
- REQ-4.3 WHEN the amount used is more than the quantity left or less than 1, THE SYSTEM SHALL respond 400 and leave the quantity unchanged.
