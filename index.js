#!/usr/bin/env node
/**
 * TaiVPS MCP Server (stdio transport, zero external dependencies, Node.js 18+)
 * Bridges MCP clients (Claude Desktop, Cursor, Windsurf, Cline) to TaiVPS API v19.
 *
 * Environment variables:
 *   TAIVPS_API_TOKEN  Required for authenticated API v19 tools (get from https://taivps.net/user-profile)
 *   TAIVPS_API_BASE   Optional, defaults to https://taivps.net/api/v19
 */

import readline from 'node:readline';

const API_BASE = (process.env.TAIVPS_API_BASE || 'https://taivps.net/api/v19').replace(/\/+$/, '');
const API_TOKEN = (process.env.TAIVPS_API_TOKEN || '').trim();
const SERVER_INFO = {
  name: 'taivps-mcp-server',
  version: '1.0.0',
};
const DEFAULT_PROTOCOL_VERSION = '2024-11-05';

const TOOLS = [
  {
    name: 'taivps_account_balance',
    description: 'Retrieve the authenticated TaiVPS account profile and current wallet balance (VND).',
    action: 'profile',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_list_vps_packages',
    description: 'List available Cloud VPS plans, CPU/RAM/NVMe specs, locations, and billing cycle pricing.',
    action: 'services',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          description: 'Optional VPS category filter (if omitted returns available plans).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_list_vps_orders',
    description: 'List active and historical Cloud VPS instances owned by the authenticated account.',
    action: 'listvps',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_list_proxy_packages',
    description: 'List Vietnam static IPv4 Proxy plans (HTTP/HTTPS & SOCKS5) and cycle pricing.',
    action: 'proxy_packages',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_list_proxy_orders',
    description: 'List proxy orders belonging to the authenticated account.',
    action: 'proxy_orders',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          description: 'Optional status filter (e.g. active, expired).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_list_n8n_packages',
    description: 'List Managed n8n & Remote MCP HTTPS VPS packages with pricing and specs.',
    action: 'n8n_packages',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_search_n8n_templates',
    description: 'Search the TaiVPS library of 500+ ready-to-import n8n & MCP workflow templates.',
    action: 'n8n_templates',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {
        q: {
          type: 'string',
          description: 'Keyword to search (e.g. telegram, mcp, rag, wordpress, vietqr).',
        },
        cat: {
          type: 'string',
          description: 'Optional category slug (e.g. vn-exclusive, ai-agent, chatbots, seo-content).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_check_domain',
    description: 'Check domain registration availability and pricing via TaiVPS API v19.',
    action: 'domain_check',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {
        domain: {
          type: 'string',
          description: 'Fully qualified domain name to check (e.g. example.com).',
        },
      },
      required: ['domain'],
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_list_tickets',
    description: 'List support tickets created by the authenticated account.',
    action: 'ticket_list',
    method: 'GET',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'taivps_create_ticket',
    description: 'Create a new technical support ticket on TaiVPS.',
    action: 'ticket_create',
    method: 'POST',
    inputSchema: {
      type: 'object',
      properties: {
        subject: {
          type: 'string',
          description: 'Concise ticket subject line.',
        },
        message: {
          type: 'string',
          description: 'Detailed description of the request or issue.',
        },
        department: {
          type: 'string',
          description: 'Optional department or category label.',
        },
        order_code: {
          type: 'string',
          description: 'Optional related order code.',
        },
      },
      required: ['subject', 'message'],
      additionalProperties: false,
    },
  },
];

const TOOL_MAP = new Map(TOOLS.map((t) => [t.name, t]));

function writeMessage(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function sendResult(id, result) {
  writeMessage({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  writeMessage({ jsonrpc: '2.0', id, error: err });
}

async function callTaiVpsApi(tool, args = {}) {
  if (!API_TOKEN) {
    throw new Error(
      'Missing TAIVPS_API_TOKEN environment variable. Copy your token from https://taivps.net/user-profile and set TAIVPS_API_TOKEN in your MCP client config.'
    );
  }

  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${API_TOKEN}`,
    'X-API-KEY': API_TOKEN,
    'User-Agent': 'taivps-mcp-server/1.0.0',
  };

  let response;
  if (tool.method === 'POST') {
    const body = new URLSearchParams();
    body.set('action', tool.action);
    body.set('auth_token', API_TOKEN);
    for (const [k, v] of Object.entries(args || {})) {
      if (v !== undefined && v !== null && v !== '') {
        body.set(k, String(v));
      }
    }
    response = await fetch(API_BASE, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: body.toString(),
    });
  } else {
    const url = new URL(API_BASE);
    url.searchParams.set('action', tool.action);
    url.searchParams.set('auth_token', API_TOKEN);
    for (const [k, v] of Object.entries(args || {})) {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    }
    response = await fetch(url.toString(), {
      method: 'GET',
      headers,
    });
  }

  const text = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`Unexpected non-JSON response (HTTP ${response.status}).`);
  }

  if (!response.ok || (parsed && parsed.status === 'error')) {
    const detail = (parsed && parsed.message) ? parsed.message : `HTTP ${response.status}`;
    throw new Error(`TaiVPS API error: ${detail}`);
  }
  return parsed;
}

async function handleRequest(req) {
  if (!req || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    if (req && req.id !== undefined) {
      sendError(req.id, -32600, 'Invalid JSON-RPC 2.0 request');
    }
    return;
  }

  const { id, method, params } = req;

  // Notifications have no id
  if (id === undefined || id === null) {
    return;
  }

  try {
    if (method === 'initialize') {
      const requestedVersion = (params && typeof params.protocolVersion === 'string')
        ? params.protocolVersion
        : DEFAULT_PROTOCOL_VERSION;
      sendResult(id, {
        protocolVersion: requestedVersion,
        capabilities: {
          tools: {},
        },
        serverInfo: SERVER_INFO,
      });
      return;
    }

    if (method === 'ping') {
      sendResult(id, {});
      return;
    }

    if (method === 'tools/list') {
      sendResult(id, {
        tools: TOOLS.map(({ name, description, inputSchema }) => ({
          name,
          description,
          inputSchema,
        })),
      });
      return;
    }

    if (method === 'tools/call') {
      const toolName = params && typeof params.name === 'string' ? params.name : '';
      const tool = TOOL_MAP.get(toolName);
      if (!tool) {
        sendError(id, -32602, `Unknown tool: ${toolName}`);
        return;
      }
      const args = (params && params.arguments && typeof params.arguments === 'object') ? params.arguments : {};
      try {
        const data = await callTaiVpsApi(tool, args);
        sendResult(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify(data, null, 2),
            },
          ],
          isError: false,
        });
      } catch (toolErr) {
        sendResult(id, {
          content: [
            {
              type: 'text',
              text: toolErr instanceof Error ? toolErr.message : String(toolErr),
            },
          ],
          isError: true,
        });
      }
      return;
    }

    sendError(id, -32601, `Method not found: ${method}`);
  } catch (err) {
    sendError(id, -32603, err instanceof Error ? err.message : 'Internal server error');
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  terminal: false,
});

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    sendError(null, -32700, 'Parse error');
    return;
  }
  handleRequest(req);
});

rl.on('close', () => {
  process.exit(0);
});
