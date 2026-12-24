# the office on Discord

This repo sets the server up (`data/discord.json`, `scripts/discord-setup.mjs`, the "Set up the Discord
server" workflow). PointCast answers the slash commands (`mhoydich/pointcast`,
`functions/api/discord/interactions.js`).

## the owner's three steps

### 1. make the server

1. In Discord, press **+** at the bottom of the server list.
2. Press **Create My Own**, then **For me and my friends**.
3. Name it `office noun` and press **Create**.

### 2. make the bot and hand GitHub its token

1. Open https://discord.com/developers/applications, press **New Application**, name it `office noun`, press **Create**.
2. On **General Information**, copy the **Application ID** for step 3. It isn't secret.
3. Press **Installation**. Set **Install Link** to **None**. Press **Save Changes**.
4. Press **Bot**. Turn **Public Bot** off. Press **Save Changes**.
5. Still on **Bot**, press **Reset Token**, then **Copy**.
6. Open https://github.com/mhoydich/officenoun/settings/secrets/actions and press **New repository secret**.
7. Name: `DISCORD_TOKEN`. Secret: paste. Press **Add secret**.

The token goes there and nowhere else. If it ever lands in a chat or a file, press **Reset Token** again.

### 3. invite the bot

1. Put your Application ID in place of `APPLICATION_ID` and open the link:

   `https://discord.com/oauth2/authorize?client_id=APPLICATION_ID&scope=bot+applications.commands&permissions=2251802229730320`

2. Pick `office noun`, press **Continue**, leave every box ticked, press **Authorize**.

That's all. The rest is ours.

## ours

1. Merge both branches. Run **Actions**, **Set up the Discord server**, **Run workflow**. The rooms get made.
2. In the run's log, find the line with `public key:`.
3. Put that key in PointCast's `functions/_lib/discord-key.mjs`, merge, and wait for the deploy.
4. Run the workflow again. It points the slash commands at PointCast.
5. In `#the-machine`, type `/dice`.

## good to know

- Running the workflow again is safe. It updates what it made and deletes nothing.
- A room it didn't make is left exactly as it is, even if it has the same name. The run says so.
  It knows its own rooms by a permission entry for the bot, so don't remove the bot from a room's permissions.
- The bot finds its server by itself. If it's ever in several and none is called `office noun`,
  add a `DISCORD_GUILD_ID` secret.
- A `DISCORD_PUBLIC_KEY` variable on the Pages project, if set, wins over `discord-key.mjs`.
- The invite asks for: manage channels, manage roles, manage messages, pin messages, send messages,
  embed links, attach files, read message history, view channels, use application commands.
- Manage Server is optional and turned on by hand in Server Settings, Roles, the bot's role. it's for the spam filters and the server's picture.
- With it, a run raises the server's safety settings (never lowers them) and keeps five filters named `office: ...`.
  A filter you switch off stays off, and words you add to one stay. To take one of ours out, remove it from
  `scripts/discord-setup.mjs` and from Server Settings.
- Each run takes mention everyone and external apps away from @everyone, and prints an invite that doesn't run out.
- Pictures come from `public/machine/bot.png` and `server.png`, and are only set where there's none.
  `node scripts/discord-setup.mjs --pictures` replaces them.
- The default `general` rooms Discord made are yours to keep or remove.
- Rename a room, a role or a pinned message's title in `data/discord.json` and you get a new one; the old one stays.
- `node scripts/discord-setup.mjs --dry` prints the plan without touching anything.
- Roles carry no extra powers. To wear **front desk**, right click your name, **Roles**.
