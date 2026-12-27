'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { loadEnvFile, parseBool, parseIntSafe } = require('./lib/env');
const { getPublicPackages, getPackageById } = require('./lib/packages');
const { executeRconCommands, pingRcon } = require('./lib/rcon');

// Load local .env if present (Railway environment variables take precedence)
loadEnvFile(path.join(__dirname, '.env'));

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

const CONFIG = {
  port: parseIntSafe(process.env.PORT, 3000, 1, 65535),
  shopName: String(process.env.SHOP_NAME || 'GoldCraft').trim().slice(0, 40),
  serverDisplayIp: String(process.env.SERVER_DISPLAY_IP || 'play.goldcraft.net').trim().slice(0, 80),
  testMode: parseBool(process.env.TEST_MODE, true),
  requestedDeliveryMode: String(process.env.DELIVERY_MODE || 'auto').trim().toLowerCase(),
  rcon: {
    host: String(process.env.MC_RCON_HOST || '').trim(),
    port: parseIntSafe(process.env.MC_RCON_PORT, 25575, 1, 65535),
    password: String(process.env.MC_RCON_PASSWORD || ''),
    timeoutMs: parseIntSafe(process.env.MC_RCON_TIMEOUT_MS, 5000, 1000, 15000)
  },
  commandTemplate: String(
    process.env.MC_COMMAND_TEMPLATE || 'give {player} minecraft:gold_ingot {amount}'
  ).trim(),
  bridgeToken: String(process.env.BRIDGE_TOKEN || '').trim(),
  rateLimitMax: parseIntSafe(process.env.RATE_LIMIT_MAX, 15, 1, 200),
  rateLimitWindowMs: parseIntSafe(process.env.RATE_LIMIT_WINDOW_MS, 60000, 5000, 3600000),
  playerCooldownSec: parseIntSafe(process.env.PLAYER_COOLDOWN_SEC, 3, 0, 3600),
  allowPublicPing: parseBool(process.env.ALLOW_PUBLIC_PING, true)
};

function resolveDeliveryMode() {
  const hasRcon = Boolean(CONFIG.rcon.host && CONFIG.rcon.password);
  if (CONFIG.requestedDeliveryMode === 'rcon') return 'rcon';
  if (CONFIG.requestedDeliveryMode === 'queue') return 'queue';
  if (CONFIG.requestedDeliveryMode === 'simulate') return 'simulate';
  return hasRcon ? 'rcon' : 'simulate';
}

const ACTIVE_DELIVERY_MODE = resolveDeliveryMode();

const USERNAME_REGEX = /^[A-Za-z0-9_]{3,16}$/;
const MAX_ORDERS = 100;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

// In-memory state (orders also persist to data/orders.json when writable)
let orders = loadOrders();
const ipBuckets = new Map();
const playerLastClaim = new Map();

function loadOrders() {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
      if (Array.isArray(raw)) return raw.slice(0, MAX_ORDERS);
    }
  } catch {
    // Ephemeral / corrupt file safely ignored
  }
  return [];
}

function saveOrders() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders.slice(0, MAX_ORDERS), null, 2), 'utf8');
  } catch {
    // Ephemeral hosting storage fallback: keep working purely in memory
  }
}

function generateOrderId() {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GLD-${token}`;
}

function buildCommands(template, values) {
  return template
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) =>
      part
        .replaceAll('{player}', values.player)
        .replaceAll('{amount}', String(values.amount))
        .replaceAll('{baseAmount}', String(values.baseAmount))
        .replaceAll('{bonus}', String(values.bonus))
        .replaceAll('{packId}', values.packId)
        .replaceAll('{packName}', values.packName)
        .replaceAll('{orderId}', values.orderId)
    );
}

function sanitizeOrderForPublic(order) {
  return {
    id: order.id,
    username: order.username,
    packageId: order.packageId,
    packageName: order.packageName,
    art: order.art,
    totalGold: order.totalGold,
    status: order.status,
    mode: order.mode,
    createdAt: order.createdAt
  };
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = ipBuckets.get(ip);
  if (!entry || now >= entry.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + CONFIG.rateLimitWindowMs });
    return { ok: true, remaining: CONFIG.rateLimitMax - 1 };
  }
  if (entry.count >= CONFIG.rateLimitMax) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { ok: false, retryAfterSec };
  }
  entry.count += 1;
  return { ok: true, remaining: CONFIG.rateLimitMax - entry.count };
}

function cleanupRateMaps() {
  const now = Date.now();
  for (const [ip, entry] of ipBuckets.entries()) {
    if (now >= entry.resetAt) ipBuckets.delete(ip);
  }
  const maxCooldownMs = Math.max(CONFIG.playerCooldownSec, 60) * 1000;
  for (const [player, ts] of playerLastClaim.entries()) {
    if (now - ts > maxCooldownMs) playerLastClaim.delete(player);
  }
}

setInterval(cleanupRateMaps, 60_000).unref();

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        reject(Object.assign(new Error('Request body too large.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload.'), { statusCode: 400 }));
      }
    });

    req.on('error', reject);
  });
}

function isAuthorizedBridge(req, urlObj) {
  if (!CONFIG.bridgeToken) return false;
  const headerToken = String(req.headers['x-bridge-token'] || '').trim();
  const queryToken = String(urlObj.searchParams.get('token') || '').trim();
  const candidate = headerToken || queryToken;
  if (!candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(CONFIG.bridgeToken);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function serveStaticFile(req, res, pathname) {
  const normalized = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(normalized).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.resolve(PUBLIC_DIR, '.' + safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // SPA fallback to index.html for unknown non-API routes
      const ext = path.extname(filePath);
      if (!ext) {
        const fallback = path.join(PUBLIC_DIR, 'index.html');
        fs.readFile(fallback, (fallbackErr, data) => {
          if (fallbackErr) {
            sendJson(res, 404, { error: 'Not found' });
            return;
          }
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'same-origin'
          });
          res.end(data);
        });
        return;
      }
      sendJson(res, 404, { error: 'Asset not found' });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheHeader = ext === '.html' ? 'no-cache' : 'public, max-age=3600';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheHeader,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin'
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(filePath).pipe(res);
  });
}

async function handleApiRequest(req, res, urlObj) {
  const { pathname } = urlObj;

  // Railway healthcheck
  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      status: 'up',
      mode: ACTIVE_DELIVERY_MODE,
      uptimeSec: Math.floor(process.uptime())
    });
    return;
  }

  // Public shop configuration & catalog
  if (pathname === '/api/config' && req.method === 'GET') {
    const rconConfigured = Boolean(CONFIG.rcon.host && CONFIG.rcon.password);
    sendJson(res, 200, {
      shopName: CONFIG.shopName,
      serverDisplayIp: CONFIG.serverDisplayIp,
      testMode: CONFIG.testMode,
      deliveryMode: ACTIVE_DELIVERY_MODE,
      rconConfigured,
      bridgeConfigured: Boolean(CONFIG.bridgeToken),
      commandPreview: CONFIG.commandTemplate,
      playerCooldownSec: CONFIG.playerCooldownSec,
      packages: getPublicPackages()
    });
    return;
  }

  // Connection status (+ optional live RCON ping)
  if (pathname === '/api/status' && req.method === 'GET') {
    const wantPing = urlObj.searchParams.get('ping') === '1';
    const rconConfigured = Boolean(CONFIG.rcon.host && CONFIG.rcon.password);
    const base = {
      ok: true,
      deliveryMode: ACTIVE_DELIVERY_MODE,
      testMode: CONFIG.testMode,
      rconConfigured,
      rconHost: rconConfigured ? `${CONFIG.rcon.host}:${CONFIG.rcon.port}` : null,
      bridgeConfigured: Boolean(CONFIG.bridgeToken),
      commandTemplate: CONFIG.commandTemplate,
      totalOrders: orders.length,
      queuedOrders: orders.filter((o) => o.status === 'queued').length
    };

    if (!wantPing) {
      sendJson(res, 200, base);
      return;
    }

    if (!CONFIG.allowPublicPing) {
      sendJson(res, 403, { ...base, ping: { ok: false, message: 'Public ping disabled.' } });
      return;
    }

    if (ACTIVE_DELIVERY_MODE === 'simulate') {
      sendJson(res, 200, {
        ...base,
        ping: {
          ok: true,
          simulated: true,
          latencyMs: 12,
          message: 'Test Dry-Run Mode active. Set MC_RCON_HOST & MC_RCON_PASSWORD to connect a live server.'
        }
      });
      return;
    }

    if (ACTIVE_DELIVERY_MODE === 'queue') {
      sendJson(res, 200, {
        ...base,
        ping: {
          ok: true,
          queuedMode: true,
          message: `Queue Bridge ready (${base.queuedOrders} pending).`
        }
      });
      return;
    }

    const limit = checkRateLimit(getClientIp(req));
    if (!limit.ok) {
      sendJson(res, 429, { ...base, ping: { ok: false, message: 'Too many pings. Please wait.' } });
      return;
    }

    try {
      const result = await pingRcon(CONFIG.rcon);
      sendJson(res, 200, {
        ...base,
        ping: {
          ok: true,
          latencyMs: result.latencyMs,
          message: result.reply || 'RCON connection verified!'
        }
      });
    } catch (err) {
      sendJson(res, 200, {
        ...base,
        ping: {
          ok: false,
          code: err.code || 'RCON_ERROR',
          message: err.message
        }
      });
    }
    return;
  }

  // Recent public claim feed
  if (pathname === '/api/orders' && req.method === 'GET') {
    sendJson(res, 200, {
      orders: orders.slice(0, 15).map(sanitizeOrderForPublic)
    });
    return;
  }

  // Claim gold (Test Mode = free instant delivery!)
  if (pathname === '/api/claim' && req.method === 'POST') {
    if (!CONFIG.testMode) {
      sendJson(res, 403, {
        ok: false,
        error: 'Payments are not enabled yet. Set TEST_MODE=true for free test claims.'
      });
      return;
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.ok) {
      sendJson(res, 429, {
        ok: false,
        error: `Whoa, speedy miner! Please wait ${rate.retryAfterSec}s before claiming again.`
      });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
      return;
    }

    const username = String(body.username || '').trim();
    const packageId = String(body.packageId || '').trim();

    if (!USERNAME_REGEX.test(username)) {
      sendJson(res, 400, {
        ok: false,
        error: 'Please enter a valid Minecraft username (3-16 letters, numbers, or _).'
      });
      return;
    }

    const pkg = getPackageById(packageId);
    if (!pkg) {
      sendJson(res, 404, {
        ok: false,
        error: 'That gold package does not exist.'
      });
      return;
    }

    const playerKey = username.toLowerCase();
    if (CONFIG.playerCooldownSec > 0) {
      const lastTs = playerLastClaim.get(playerKey) || 0;
      const elapsedSec = (Date.now() - lastTs) / 1000;
      if (elapsedSec < CONFIG.playerCooldownSec) {
        const wait = Math.ceil(CONFIG.playerCooldownSec - elapsedSec);
        sendJson(res, 429, {
          ok: false,
          error: `${username} just claimed gold! Wait ${wait}s before sending another pack.`
        });
        return;
      }
    }

    const orderId = generateOrderId();
    const commands = buildCommands(CONFIG.commandTemplate, {
      player: username,
      amount: pkg.totalGold,
      baseAmount: pkg.baseGold,
      bonus: pkg.bonusGold,
      packId: pkg.id,
      packName: pkg.name,
      orderId
    });

    const order = {
      id: orderId,
      username,
      packageId: pkg.id,
      packageName: pkg.name,
      art: pkg.art,
      baseGold: pkg.baseGold,
      bonusGold: pkg.bonusGold,
      totalGold: pkg.totalGold,
      commands,
      mode: ACTIVE_DELIVERY_MODE,
      status: 'pending',
      serverReply: '',
      createdAt: new Date().toISOString()
    };

    if (ACTIVE_DELIVERY_MODE === 'rcon') {
      try {
        const rconResults = await executeRconCommands(CONFIG.rcon, commands);
        order.status = 'delivered';
        order.serverReply = rconResults
          .map((r) => r.response)
          .filter(Boolean)
          .join(' | ') || 'Command executed successfully!';
      } catch (err) {
        console.error(`[RCON ERROR] ${orderId} (${username}):`, err.message);
        sendJson(res, 502, {
          ok: false,
          code: err.code || 'RCON_ERROR',
          error: `Could not deliver to Minecraft server: ${err.message}`
        });
        return;
      }
    } else if (ACTIVE_DELIVERY_MODE === 'queue') {
      order.status = 'queued';
      order.serverReply = 'Added to server delivery queue! Your Minecraft bridge will pick it up shortly.';
    } else {
      order.status = 'simulated';
      order.serverReply = 'Test Dry-Run Mode: command prepared cleanly (connect RCON in Railway Variables for live delivery).';
    }

    playerLastClaim.set(playerKey, Date.now());
    orders.unshift(order);
    if (orders.length > MAX_ORDERS) orders = orders.slice(0, MAX_ORDERS);
    saveOrders();

    console.log(
      `[CLAIM] ${order.id} | ${order.status.toUpperCase()} | ${username} <- ${pkg.totalGold} Gold (${pkg.name}) | cmd: ${commands.join('; ')}`
    );

    sendJson(res, 200, {
      ok: true,
      order: {
        ...sanitizeOrderForPublic(order),
        baseGold: order.baseGold,
        bonusGold: order.bonusGold,
        commands: order.commands,
        serverReply: order.serverReply
      },
      message:
        order.status === 'delivered'
          ? `Sent ${pkg.totalGold.toLocaleString()} Gold to ${username} on your Minecraft server!`
          : order.status === 'queued'
            ? `Queued ${pkg.totalGold.toLocaleString()} Gold for ${username}! Your server bridge will deliver it in seconds.`
            : `Test claimed ${pkg.totalGold.toLocaleString()} Gold for ${username}! (Dry-Run Mode)`
    });
    return;
  }

  // Optional Plugin / Skript Queue Bridge endpoints
  if (pathname === '/api/bridge/pending' && req.method === 'GET') {
    if (!isAuthorizedBridge(req, urlObj)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized bridge token.' });
      return;
    }
    const pending = orders
      .filter((o) => o.status === 'queued')
      .reverse()
      .map((o) => ({
        id: o.id,
        username: o.username,
        amount: o.totalGold,
        packageName: o.packageName,
        commands: o.commands,
        createdAt: o.createdAt
      }));
    sendJson(res, 200, { ok: true, pending });
    return;
  }

  if (pathname === '/api/bridge/ack' && req.method === 'POST') {
    if (!isAuthorizedBridge(req, urlObj)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized bridge token.' });
      return;
    }
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
      return;
    }
    const ids = Array.isArray(body.ids)
      ? body.ids.map(String)
      : body.id
        ? [String(body.id)]
        : [];
    let updated = 0;
    for (const order of orders) {
      if (ids.includes(order.id) && order.status === 'queued') {
        order.status = 'delivered';
        order.serverReply = 'Delivered via Server Bridge!';
        updated += 1;
      }
    }
    if (updated > 0) saveOrders();
    sendJson(res, 200, { ok: true, updated });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'API endpoint not found.' });
}

const server = http.createServer((req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      handleApiRequest(req, res, urlObj).catch((err) => {
        console.error('[API ERROR]', err);
        if (!res.headersSent) {
          sendJson(res, 500, { ok: false, error: 'Internal server error.' });
        }
      });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }
    serveStaticFile(req, res, urlObj.pathname);
  } catch (err) {
    console.error('[SERVER ERROR]', err);
    if (!res.headersSent) {
      sendJson(res, 500, { ok: false, error: 'Server error' });
    }
  }
});

server.listen(CONFIG.port, '0.0.0.0', () => {
  console.log('====================================================');
  console.log(`  ${CONFIG.shopName.toUpperCase()} — Minecraft Gold Shop`);
  console.log(`  Listening on: http://localhost:${CONFIG.port}`);
  console.log(`  Test Mode:    ${CONFIG.testMode ? 'ON (Free claims enabled)' : 'OFF'}`);
  console.log(`  Delivery:     ${ACTIVE_DELIVERY_MODE.toUpperCase()}`);
  if (ACTIVE_DELIVERY_MODE === 'rcon') {
    console.log(`  RCON Target:  ${CONFIG.rcon.host}:${CONFIG.rcon.port}`);
  } else if (ACTIVE_DELIVERY_MODE === 'queue') {
    console.log(`  Bridge Token: ${CONFIG.bridgeToken ? 'Configured' : 'MISSING! Set BRIDGE_TOKEN'}`);
  } else {
    console.log('  Tip: Set MC_RCON_HOST & MC_RCON_PASSWORD for live delivery.');
  }
  console.log('====================================================');
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down cleanly...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
