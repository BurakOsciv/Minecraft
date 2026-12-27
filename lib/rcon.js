'use strict';

const net = require('net');

const PACKET_TYPE_AUTH = 3;
const PACKET_TYPE_AUTH_RESPONSE = 2;
const PACKET_TYPE_COMMAND = 2;
const PACKET_TYPE_RESPONSE = 0;

function encodePacket(requestId, type, body) {
  const bodyBuf = Buffer.from(body, 'utf8');
  const packetSize = 4 + 4 + bodyBuf.length + 2; // id + type + body + two null bytes
  const buffer = Buffer.alloc(4 + packetSize);
  buffer.writeInt32LE(packetSize, 0);
  buffer.writeInt32LE(requestId, 4);
  buffer.writeInt32LE(type, 8);
  bodyBuf.copy(buffer, 12);
  buffer.writeUInt8(0, 12 + bodyBuf.length);
  buffer.writeUInt8(0, 13 + bodyBuf.length);
  return buffer;
}

function decodePackets(buffer) {
  const packets = [];
  let offset = 0;

  while (offset + 4 <= buffer.length) {
    const size = buffer.readInt32LE(offset);
    if (size < 10 || size > 1024 * 1024) {
      throw new Error(`Invalid RCON packet length: ${size}`);
    }
    const totalLength = 4 + size;
    if (offset + totalLength > buffer.length) {
      break; // wait for more TCP bytes
    }

    const id = buffer.readInt32LE(offset + 4);
    const type = buffer.readInt32LE(offset + 8);
    const bodyEnd = offset + totalLength - 2;
    const body = buffer.toString('utf8', offset + 12, bodyEnd);
    packets.push({ id, type, body });
    offset += totalLength;
  }

  return { packets, remainder: buffer.subarray(offset) };
}

/**
 * Executes one or more commands over the Valve Source RCON TCP protocol
 * (supported by Vanilla, Paper, Spigot, Purpur, Fabric, and Forge servers).
 */
async function executeRconCommands(config, commands) {
  const host = String(config.host || '').trim();
  const port = Number(config.port) || 25575;
  const password = String(config.password ?? '');
  const timeoutMs = Number(config.timeoutMs) || 5000;

  if (!host) {
    const err = new Error('MC_RCON_HOST is not configured.');
    err.code = 'RCON_NOT_CONFIGURED';
    throw err;
  }
  if (!password) {
    const err = new Error('MC_RCON_PASSWORD is not configured.');
    err.code = 'RCON_NOT_CONFIGURED';
    throw err;
  }

  const commandList = (Array.isArray(commands) ? commands : [commands])
    .map((c) => String(c).trim())
    .filter(Boolean);

  if (commandList.length === 0) {
    throw new Error('No RCON commands provided.');
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let authenticated = false;
    let pendingBuffer = Buffer.alloc(0);
    let nextRequestId = 10;
    let authRequestId = 1;
    let currentCommandIndex = -1;
    let currentCommandId = -1;
    let currentResponse = '';
    const responses = [];

    const socket = net.createConnection({ host, port });

    const cleanup = () => {
      clearTimeout(timer);
      socket.removeAllListeners();
      if (!socket.destroyed) {
        socket.end();
        socket.destroy();
      }
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const succeed = (value) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const timer = setTimeout(() => {
      const err = new Error(`RCON connection timed out after ${timeoutMs}ms (${host}:${port}).`);
      err.code = 'RCON_TIMEOUT';
      fail(err);
    }, timeoutMs);

    const sendNextCommand = () => {
      currentCommandIndex += 1;
      if (currentCommandIndex >= commandList.length) {
        succeed(responses);
        return;
      }
      currentResponse = '';
      currentCommandId = nextRequestId++;
      socket.write(encodePacket(currentCommandId, PACKET_TYPE_COMMAND, commandList[currentCommandIndex]));
    };

    socket.on('connect', () => {
      socket.write(encodePacket(authRequestId, PACKET_TYPE_AUTH, password));
    });

    socket.on('data', (chunk) => {
      try {
        pendingBuffer = Buffer.concat([pendingBuffer, chunk]);
        const { packets, remainder } = decodePackets(pendingBuffer);
        pendingBuffer = remainder;

        for (const packet of packets) {
          if (!authenticated) {
            if (packet.type === PACKET_TYPE_AUTH_RESPONSE) {
              if (packet.id === -1) {
                const err = new Error('RCON authentication failed. Check MC_RCON_PASSWORD.');
                err.code = 'RCON_AUTH_FAILED';
                fail(err);
                return;
              }
              if (packet.id === authRequestId) {
                authenticated = true;
                sendNextCommand();
              }
            }
            continue;
          }

          if (packet.id === currentCommandId && packet.type === PACKET_TYPE_RESPONSE) {
            currentResponse += packet.body;
            // Minecraft RCON typically fits replies in one packet; resolve shortly after.
            // Immediately store and move on for crisp, low-latency responses.
            responses.push({
              command: commandList[currentCommandIndex],
              response: currentResponse.replace(/§[0-9a-fk-or]/gi, '').trim()
            });
            sendNextCommand();
          }
        }
      } catch (err) {
        fail(err);
      }
    });

    socket.on('error', (err) => {
      const wrapped = new Error(`RCON network error (${host}:${port}): ${err.message}`);
      wrapped.code = err.code || 'RCON_NETWORK_ERROR';
      fail(wrapped);
    });

    socket.on('close', () => {
      if (!settled) {
        const err = new Error('RCON connection closed unexpectedly by server.');
        err.code = 'RCON_CLOSED';
        fail(err);
      }
    });
  });
}

async function pingRcon(config) {
  const startedAt = Date.now();
  const results = await executeRconCommands(config, ['list']);
  return {
    ok: true,
    latencyMs: Date.now() - startedAt,
    reply: results[0]?.response || 'Connected'
  };
}

module.exports = { executeRconCommands, pingRcon };
