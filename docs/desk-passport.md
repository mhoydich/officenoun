# Town Passport at the open office

Start at [the visitor desk](https://officenoun.xyz/kit/passport/) or go straight to [the open office](https://officenoun.xyz/open/). A name is optional at the office. Saving a badge is a separate choice on the visitor page. Sitting under a name at the office also saves a badge on browsers that support it.

## Take a job into the office

- Share [a writing desk](https://officenoun.xyz/open/#desk=writing) or make a link from [the list of jobs](https://officenoun.xyz/open/desk.json). Use one listed job, percent-encoded. The fragment is removed after reading. Unknown jobs or extra fields are ignored.
- A four-note knock recalls one job from this browser. It gives no access to a badge. Sound starts off.
- An invitation contains the host’s public badge ID, display name and an optional job. The guest checks the host signature before accepting and countersigns locally. Multiple guests can use a link during its two-minute window. Closing the panel hides the link. It stays valid until expiry.
- An invitation demonstrates control of two badge keys. It grants no access, reserves no seat and sends no acknowledgement. The guest can change the job. Joining the public board still takes an explicit action.

## Bring a PointCast card

1. Pick [continue with PointCast](https://officenoun.xyz/kit/passport/#pointcast) at the visitor desk or the office. You can also start after picking a job. In the PointCast tab, check that the requesting site is `https://officenoun.xyz`. The consent page may label the site by its address.
2. If you approve, check the proposed nickname or pick an existing badge by its ID. You can use a different nickname. A missing card leaves the name blank. Backing out leaves your saved badges alone.
3. On your own device, you can ask this browser to suggest the same badge on future visits through PointCast. This is off by default. To remove it, select that badge in town passport and press **forget this badge’s PointCast shortcut**. The badge and its history stay here.
4. Choose **save badge** or **use badge** to return. Taking a desk is a separate action. A PointCast name cannot recover a badge on another device.

[Phone preview](./town-passport/pointcast-phone.png) · [Returning visitor](./town-passport/pointcast-desktop.png). Both examples use fictional card data.

## Carry a badge to another browser

1. Choose **save a private picture** or **take my badge to another device** after leaving a desk. Use a new passphrase of at least 12 characters.
2. Save the original private PNG and store the phrase separately. The image and the public ID are visible. The file carries a passphrase-encrypted copy of the badge key. Re-encoding the image or taking a screenshot can remove the data.
3. Open [bring back a badge](https://officenoun.xyz/kit/passport/#restore), select the file, enter the phrase and check the name and ID. Only **use this badge** writes it to the browser. Local visit history and handles for that ID remain in place. They do not transfer in the encrypted payload.
4. On shared devices, anyone with access to that browser profile can use its saved badges. **Remove this badge** deletes the local record. Other open office tabs drop the removed badge without posting a departure or choosing someone else. Previously posted notes, invitations already shared and downloaded copies remain. A person with the private PNG and phrase can still restore it.

The normal desk picture is created separately, without the badge key. Existing office passkeys can still be read. New passkey enrollment is disabled. The office cannot recover a lost phrase or a badge after the last copy is removed.

## Link a GitHub profile

After sitting with a badge, choose **link a GitHub profile**. Checking a public bio and posting the result to the board are separate choices. The link is for this visit. Earlier board notes stay public after hiding or leaving. See [the steps and operator settings](./town-passport.md#show-a-github-profile-on-one-visit).

## Presence and accounts

**Look in** joins the Office Noun floor on PointCast with a random Noun and a temporary session ID. Hiding the page disconnects the socket. Closing the panel or leaving stops reconnection. A disconnected room never falls back to a town-wide headcount. The desk and Passport are excluded from the site’s automatic dock and visit counter. The office itself still reads its public board.

[The public manifest](https://officenoun.xyz/town.json) describes local badges. Follow the homepage’s `describedby` link or the `town` field in [the agent directory](https://officenoun.xyz/agents.json) on hosts that omit dot directories. The same data is available [inside the kit](https://officenoun.xyz/kit/passport/town.json). PointCast handles its own sign-in and approval. Office Noun requests a one-time card and keeps badge access local. It issues no account session and requests no wallet permission. The optional identity-provider helpers in the reusable script require a separate, configured server.

## Verification

Run `npm run build` and `npm test`. With a test board and an intercepted socket, check two isolated browser profiles. The address that signed a visit should match the one recovered from its private picture. Verify that the ordinary PNG has no `town-passport` chunk, that a wrong phrase leaves the other profile unchanged, and that opening a link creates no post. Check a host and guest separately, including a changed job and an expired invitation.

To exercise the card handoff, serve the build at the canonical origin in an isolated browser with network interception. Use a simulated PointCast member, authorization response and token exchange. Check consent and refusal, a wrong or replayed state, a missing card, an edited nickname, and an optional shortcut across visits. The return URL should clear before exchange. The job stays in the initiating tab. The board should see no write until the visitor takes a desk.

In a single profile, open two tabs with the same badge. Remove it on the visitor page while the office shows a suggested job. Taking the job should ask for a name and send no note. Repeat with two badges that share a display name, with an active visit and with a private download ready. Verify the other badge stays usable, the stale visit clears, and the download link is revoked. Repeat with tab notifications blocked to exercise the storage checks on use.

[Desktop view](./town-passport/desktop.png) · [Phone layout](./town-passport/phone.png) · [Badge removed in another tab](./town-passport/badge-removed.png)
