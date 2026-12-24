# the office on Discord

Two halves. This repo sets the server up (`data/discord.json`, `scripts/discord-setup.mjs`, the
"Set up the Discord server" workflow). PointCast answers the slash commands
(`mhoydich/pointcast`, `functions/api/discord/interactions.js`). Both branches need to be merged first.

## the owner's clicks

Make the server

1. In the Discord app, press the **+** at the bottom of the server list, then **Create My Own**, then **For me and my friends**.
2. Call it `office noun` and press **Create**.
3. Open **User Settings** (the gear), **Advanced**, and turn on **Developer Mode**.
4. Right click the server's icon and press **Copy Server ID**. Keep it for step 15.

Make the bot

5. Go to https://discord.com/developers/applications and press **New Application**. Call it `office noun`.
6. On **General Information**, note two things: the **Application ID** and the **Public Key**. Neither is secret.
7. On **Installation**, set **Install Link** to **None** and save.
8. On **Bot**, turn **Public Bot** off and save. Leave the three privileged intents off.

Invite it

9. Take this link, put your Application ID where it says `APPLICATION_ID`, and open it:

   `https://discord.com/oauth2/authorize?client_id=APPLICATION_ID&scope=bot+applications.commands&permissions=2251802229730320`

10. Pick `office noun`, leave every box ticked, and press **Authorize**.

    The number is: manage channels, manage roles, manage messages, pin messages, send messages,
    embed links, attach files, read message history, view channels and use application commands.
    (Discord split pinning away from manage messages, so it is listed on its own.)

The token

11. Back on the **Bot** page, press **Reset Token**, then **Copy**. It is shown once.
12. Go to this repository on GitHub: **Settings**, **Secrets and variables**, **Actions**.
13. Press **New repository secret**. Name `DISCORD_TOKEN`, paste the token, press **Add secret**.
14. Never paste the token into a chat, a file or a message. If you ever do, press **Reset Token** again.
15. Press **New repository secret** again. Name `DISCORD_GUILD_ID`, paste the Server ID from step 4.

Set the server up

16. In this repository: **Actions**, **Set up the Discord server**, **Run workflow**, **Run workflow**.
17. Wait for the green tick. The rooms, roles, pinned messages and commands are there.

Turn the commands on

18. In Cloudflare: **Workers & Pages**, **pointcast**, **Settings**, **Variables and secrets**, **Add**.
    Name `DISCORD_PUBLIC_KEY`, value the Public Key from step 6, for **Production**. Save.
19. Redeploy PointCast so it picks the key up (GitHub, the pointcast repository, **Actions**,
    **Deploy PointCast to Cloudflare Pages**, **Run workflow**). Wait for the green tick.
20. Back at https://discord.com/developers/applications, **General Information**, set
    **Interactions Endpoint URL** to `https://pointcast.xyz/api/discord/interactions` and save.
    Discord tests it as you save. If it refuses, the key or the deploy isn't there yet.
21. In the-machine, type `/dice`.

Last, give yourself the **front desk** role: right click your name, **Roles**.

## good to know

- Running the workflow again is safe. It updates what it made and deletes nothing.
- A room it didn't make is left exactly as it is, even if it has the same name. The run says so.
  It knows its own rooms by a permission entry for the bot, so don't remove the bot from a room's permissions.
- The default `general` rooms Discord made are yours to keep or remove.
- Rename a room, a role or a pinned message's title in `data/discord.json` and you get a new one; the old one stays.
- `node scripts/discord-setup.mjs --dry` prints the plan without touching anything.
- Roles carry no extra powers. Give them out by hand.
