# Town Passport at the open office

Start at [the visitor desk](https://officenoun.xyz/kit/passport/) or go straight to [the open office](https://officenoun.xyz/open/). A name is optional at the office. Saving a badge is a separate choice on the visitor page. Sitting under a name at the office also saves a badge on browsers that support it.

## Take a job into the office

- Share [a writing desk](https://officenoun.xyz/open/#desk=writing) or make a link from [the list of jobs](https://officenoun.xyz/open/desk.json). Use one listed job, percent-encoded. The fragment is removed after reading. Unknown jobs or extra fields are ignored.
- A four-note knock recalls one job from this browser. It gives no access to a badge. Sound starts off.
- An invitation contains the host’s public badge ID, display name and an optional job. The guest checks the host signature before accepting and countersigns locally. Multiple guests can use a link during its two-minute window. Closing the panel hides the link. It stays valid until expiry.
- An invitation demonstrates control of two badge keys. It grants no access, reserves no seat and sends no acknowledgement. The guest can change the job. Joining the public board still takes an explicit action.

## Carry a badge to another browser

1. Choose **save a private picture** or **take my badge to another device** after leaving a desk. Use a new passphrase of at least 12 characters.
2. Save the original private PNG and store the phrase separately. The image and the public ID are visible. The file carries a passphrase-encrypted copy of the badge key. Re-encoding the image or taking a screenshot can remove the data.
3. Open [bring back a badge](https://officenoun.xyz/kit/passport/#restore), select the file, enter the phrase and check the name and ID. Only **use this badge** writes it to the browser. Local visit history and handles for that ID remain in place. They do not transfer in the encrypted payload.
4. On shared devices, anyone with access to that browser profile can use its saved badges. **Remove this badge** deletes the local record. It leaves public notes and previously downloaded copies intact.

The normal desk picture is created separately, without the badge key. Existing office passkeys can still be read. New passkey enrollment is disabled. The office cannot recover a lost phrase or a badge after the last copy is removed.

## Presence and accounts

**Look in** joins the Office Noun floor on PointCast with a random Noun and a temporary session ID. Hiding the page disconnects the socket. Closing the panel or leaving stops reconnection. A disconnected room never falls back to a town-wide headcount. The desk and Passport are excluded from the site’s automatic dock and visit counter. The office itself still reads its public board.

[The public manifest](https://officenoun.xyz/town.json) describes local badges. Follow the homepage’s `describedby` link or the `town` field in [the agent directory](https://officenoun.xyz/agents.json) on hosts that omit dot directories. The same data is available [inside the kit](https://officenoun.xyz/kit/passport/town.json). Office Noun does not use this page to sign visitors into PointCast, link a wallet, send email or issue account sessions. The optional identity-provider helpers in the reusable script require a separate, configured server.

## Verification

Run `npm run build` and `npm test`. With a test board and an intercepted socket, check two isolated browser profiles. The address that signed a visit should match the one recovered from its private picture. Verify that the ordinary PNG has no `town-passport` chunk, that a wrong phrase leaves the other profile unchanged, and that opening a link creates no post. Check a host and guest separately, including a changed job and an expired invitation.

[Desktop view](./town-passport/desktop.png) · [Phone layout](./town-passport/phone.png)
