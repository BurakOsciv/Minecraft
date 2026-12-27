# GoldCraft — Stylized Cartoon Minecraft Gold Shop

A vibrant, cartoon-styled Minecraft Gold Shop designed with tactile 3D comic UI, custom SVG voxel gold artwork, smooth spring animations, Web Audio sound effects, canvas gold-coin confetti bursts, and **zero npm dependencies** — ready to run locally and deploy straight to **Railway** via **GitHub**!

## Features
- **Press-to-Open Shop Flow**: Animated hero stage with a spinning 3D voxel gold cube and a big **`OPEN GOLD SHOP`** button that transitions smoothly into the full Gold Vault catalog.
- **6 Custom-Illustrated Gold Packs**: Nugget Pouch, Ingot Stack, Miner's Chest, Gold Vault Crate, Royal Gold Barrel, and Dragon's Hoard — all crisp inline SVG artwork with hover & float animations.
- **Minecraft Account Input + Live Avatar**: Players enter their Minecraft username (`3–16` chars) with instant skin head preview (`mc-heads.net` / `minotar.net` + built-in cartoon Steve fallback).
- **Free Test Mode (No Purchase Required)**: Claims skip payment right now so you can test the checkout UI, animations, confetti burst, and live Minecraft server gold delivery.
- **Built-in Minecraft Server Integration**:
  - **RCON Direct Mode** (default when `MC_RCON_HOST` & `MC_RCON_PASSWORD` are set) — works with Vanilla, Paper, Spigot, Purpur, Fabric, and Forge with zero plugins!
  - **Queue Bridge Mode** (`DELIVERY_MODE=queue`) — optional HTTP polling endpoints (`/api/bridge/pending` & `/api/bridge/ack`) if your host blocks RCON.
  - **Test Dry-Run Mode** (default out of the box) — simulates delivery cleanly until you connect your server.
- **GitHub Auto-Push Script**: Double-click `push-to-github.bat` to initialize, safely ignore `.env`, commit, and push to GitHub.

---

## 1. Test Locally
Double-click **`start-local.bat`** (or run `npm start`) and open **http://localhost:3000**.

## 2. Auto-Push to GitHub
1. Create an empty repository on [GitHub](https://github.com/new) (e.g. `goldcraft-shop`).
2. Double-click **`push-to-github.bat`**.
3. Paste your GitHub repository URL when prompted — it initializes Git, checks that `.env` is safely ignored, commits, and pushes to `main`.
4. Anytime you make edits later, just double-click `push-to-github.bat` again!

## 3. Deploy to Railway
1. Go to [Railway](https://railway.com) → **New Project** → **Deploy from GitHub Repo**.
2. Select your `goldcraft-shop` repository. Railway auto-detects `railway.json` and `package.json` (`node server.js`, healthcheck `/api/health`).
3. Open **Settings → Networking → Generate Domain** to get your live HTTPS shop link!

## 4. Connect Your Minecraft Server (Live Gold Delivery!)
### Step A — Enable RCON on your Minecraft server
In your server's `server.properties`:
```properties
enable-rcon=true
rcon.port=25575
rcon.password=CHANGE_ME_TO_A_STRONG_PASSWORD
```
Restart your Minecraft server and make sure the RCON port (`25575` or your host's assigned port) is open in your server panel/firewall.

### Step B — Set Railway Environment Variables
In Railway → your service → **Variables**, add:

| Variable | Example | Description |
| --- | --- | --- |
| `SHOP_NAME` | `GoldCraft` | Store name in the navbar |
| `SERVER_DISPLAY_IP` | `play.yourserver.com` | Copyable IP pill in the navbar |
| `TEST_MODE` | `true` | Free test claims without payment |
| `DELIVERY_MODE` | `auto` | Uses `rcon` automatically when configured |
| `MC_RCON_HOST` | `123.45.67.89` | Your Minecraft server public IP/hostname |
| `MC_RCON_PORT` | `25575` | Your server's RCON port |
| `MC_RCON_PASSWORD` | `your-secret-password` | Matches `rcon.password` |
| `MC_COMMAND_TEMPLATE` | `give {player} minecraft:gold_ingot {amount}` | Command run on claim |

### Command Template Examples
- **Vanilla / Paper Gold Ingots**: `give {player} minecraft:gold_ingot {amount}`
- **EssentialsX / Vault Economy**: `eco give {player} {amount}`
- **PlayerPoints / Coins**: `points give {player} {amount}`
- **Multiple commands (separate with `;`)**:
  `eco give {player} {amount};title {player} title {"text":"+{amount} GOLD!","color":"gold","bold":true}`

Then click the **gear icon** in the top navbar of your live shop and press **Test Connection** to verify RCON!

> **Security Tip:** Never put `MC_RCON_PASSWORD` inside GitHub code or `.env` commits — `.gitignore` automatically blocks `.env`. Always set secrets in **Railway → Variables**.
