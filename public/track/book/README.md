# The form book (CC0)

Plain pages, local Jost, no build step. The guests have their own page at `guests/`.

Refresh the book and run the tests from the repo root.

    node scripts/form-book.mjs
    npm test

By default the book runs through the most recent complete five-minute slot.
For a specific finish, pass its ISO cutoff after the script name. The cutoff
must be at least as recent as the one in `totals.json` and cannot be in the future.
Use the exported `tally` function with the saved numbers to read an earlier
edition in memory.

The script replays the saved numbers with horses.js, guests.js and race.js in
a VM and checks the records and guest fields against the published files.
It requests only new quicknet rounds, four at a time. A mismatch or a missing,
malformed or wrong-round response stops the refresh before it writes any files.
The source is the public HTTPS API. The script does not verify BLS signatures.

`totals.json` is the small file visitors read. `numbers.json` preserves the input
numbers for offline replay in the test. The book reconstructs each race from
those numbers. It has no record of who watched. Missing numbers keep the
current edition in place. The same refresh also writes
`../ticket/numbers.json`, just the recorded guest races with their fields and
rounds. An old ticket can replay its own finish even after its horse returns.
When adding a future guest, refresh the snapshot to include the new horse.
If the saved history fails to replay, compare the rules and the three data files
with the last approved edition before retrying. Publication is a separate reviewed change.

Places mean top three including wins. Best/worst are fastest/slowest elapsed
finish times, with the earliest race retained on exact ties. Regulars include
all their starts, including invitations. Unrun guests have zero counts and null
best/worst. Sorting ties use horse ID, so the table remains steady.
