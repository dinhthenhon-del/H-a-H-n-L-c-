#!/usr/bin/env node
/**
 * Pure Node.js Model Context Protocol (MCP) Stdio Bridge for Blender
 * Bypasses Windows Smart App Control blocks on Python/uvx by using Node.js directly.
 * Connects to the Antigravity Blender Add-on TCP socket on 127.0.0.1:9876.
 */
import net from 'node:net';
import readline from 'node:readline';

const BLENDER_HOST = process.env.BLENDER_HOST || '127.0.0.1';
const BLENDER_PORT = Number(process.env.BLENDER_PORT || 9876);

function callBlender(type, params = {}) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    let buffer = '';
    client.setTimeout(120000);

    client.connect(BLENDER_PORT, BLENDER_HOST, () => {
      client.write(JSON.stringify({ type, params }) + '\n');
    });

    client.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const idx = buffer.indexOf('\n');
      if (idx !== -1) {
        const line = buffer.slice(0, idx).trim();
        client.destroy();
        try {
          resolve(JSON.parse(line));
        } catch (err) {
          reject(new Error(`Invalid JSON from Blender: ${err.message}`));
        }
      }
    });

    client.on('timeout', () => {
      client.destroy();
      reject(new Error('Timed out waiting for Blender response (120s).'));
    });

    client.on('error', (err) => {
      client.destroy();
      reject(
        new Error(
          `Cannot connect to Blender on ${BLENDER_HOST}:${BLENDER_PORT} (${err.message}). Make sure Blender is open, the 'Antigravity Blender MCP Bridge' add-on is enabled, and you clicked 'Start Antigravity MCP Server' in the N-panel.`
        )
      );
    });
  });
}

const TOOLS = [
  {
    name: 'get_scene_info',
    description:
      'Get full information about the current Blender scene: objects, active camera, render engine, resolution, and transparency settings.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_object_info',
    description: 'Get transform, dimensions, vertex/polygon count, modifiers, and materials of a named Blender object.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Exact object name in Blender scene' },
      },
      required: ['name'],
    },
  },
  {
    name: 'execute_blender_code',
    description:
      'Execute Python (bpy) code directly inside the live Blender session to create/modify 3D models, materials, 2D toon cel-shaders, Grease Pencil outlines, lighting, cameras, or animations. Assign `result = ...` or `print(...)` to return data.',
    inputSchema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Python code using `bpy` to run inside Blender' },
      },
      required: ['code'],
    },
  },
  {
    name: 'render_scene_to_png',
    description:
      'Render the active Blender scene camera directly to a PNG file (supports transparent RGBA background for game sprites/props).',
    inputSchema: {
      type: 'object',
      properties: {
        output_path: {
          type: 'string',
          description: 'Absolute file path to save the rendered PNG (e.g. d:/CUNG ĐÌNH/public/assets/prop.png)',
        },
        width: { type: 'number', description: 'Optional render width in pixels (e.g. 1024)' },
        height: { type: 'number', description: 'Optional render height in pixels (e.g. 1024)' },
        transparent: {
          type: 'boolean',
          description: 'Whether to render with transparent alpha background (default: true)',
        },
      },
      required: ['output_path'],
    },
  },
];

function sendJsonRpc(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({
  input: process.stdin,
  terminal: false,
});

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  // Notifications have no `id`
  if (req.id === undefined || req.id === null) {
    return;
  }

  try {
    if (req.method === 'initialize') {
      sendJsonRpc({
        jsonrpc: '2.0',
        id: req.id,
        result: {
          protocolVersion: req.params?.protocolVersion || '2024-11-05',
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: 'antigravity-blender-bridge',
            version: '1.0.0',
          },
        },
      });
    } else if (req.method === 'ping') {
      sendJsonRpc({ jsonrpc: '2.0', id: req.id, result: {} });
    } else if (req.method === 'tools/list') {
      sendJsonRpc({
        jsonrpc: '2.0',
        id: req.id,
        result: { tools: TOOLS },
      });
    } else if (req.method === 'tools/call') {
      const toolName = req.params?.name;
      const args = req.params?.arguments || {};

      let blenderCmd = null;
      if (toolName === 'get_scene_info') blenderCmd = { type: 'get_scene_info', params: {} };
      else if (toolName === 'get_object_info') blenderCmd = { type: 'get_object_info', params: { name: args.name } };
      else if (toolName === 'execute_blender_code') blenderCmd = { type: 'execute_code', params: { code: args.code } };
      else if (toolName === 'render_scene_to_png') blenderCmd = { type: 'render_scene', params: args };
      else {
        sendJsonRpc({
          jsonrpc: '2.0',
          id: req.id,
          result: {
            isError: true,
            content: [{ type: 'text', text: `Unknown tool: ${toolName}` }],
          },
        });
        return;
      }

      const resp = await callBlender(blenderCmd.type, blenderCmd.params);
      if (resp.status === 'error') {
        sendJsonRpc({
          jsonrpc: '2.0',
          id: req.id,
          result: {
            isError: true,
            content: [{ type: 'text', text: `Blender Error:\n${resp.message}` }],
          },
        });
      } else {
        sendJsonRpc({
          jsonrpc: '2.0',
          id: req.id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(resp.result, null, 2) }],
          },
        });
      }
    } else {
      sendJsonRpc({
        jsonrpc: '2.0',
        id: req.id,
        error: { code: -32601, message: `Method not found: ${req.method}` },
      });
    }
  } catch (err) {
    sendJsonRpc({
      jsonrpc: '2.0',
      id: req.id,
      result: {
        isError: true,
        content: [{ type: 'text', text: String(err.message || err) }],
      },
    });
  }
});
