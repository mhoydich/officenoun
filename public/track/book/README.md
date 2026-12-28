# The form book (CC0)

Plain pages, local Jost, no build step. The guests have their own page at `guests/`.

Refresh from the repo root:

    node scripts/form-book.mjs 2026-12-25T23:20:00.000Z
    npm test

Omit the ISO argument to use the current time. Only fully elapsed five-minute
slots are counted, beginning with race 1. The script loads horses.js, guests.js
and race.js unchanged in a VM, fetches each selected quicknet round, and fails
before writing if any response is missing, malformed or for the wrong round.
It uses the public HTTPS API; it does not independently verify BLS signatures.

`totals.json` is the small file visitors read. `numbers.json` preserves the input
numbers for offline replay in the test. The book reconstructs what the public
numbers produce, not whether a particular browser saw a race. No invented
results when drand is unavailable. The same refresh also writes
`../ticket/numbers.json`, just the recorded guest races with their fields and
rounds. An old ticket can replay its own finish even after its horse returns.
Updating rules or guest schedules requires
regenerating the snapshot. Publication is a separate reviewed change.

Places mean top three including wins. Best/worst are fastest/slowest elapsed
finish times, with the earliest race retained on exact ties. Regulars include
all their starts, including invitations. Unrun guests have zero counts and null
best/worst. Sorting ties use horse ID, so the table remains steady.
