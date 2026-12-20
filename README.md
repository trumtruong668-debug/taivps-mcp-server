# taivps-mcp-server

Official Model Context Protocol (MCP) stdio server for **[TaiVPS](https://taivps.net/mcp-server)** — connect Claude Desktop, Cursor, Windsurf, Cline, and compatible AI agents to Cloud VPS, Managed n8n & Remote MCP, Vietnam static IPv4 Proxy, Domains, and Support Tickets via [API v19](https://taivps.net/api-docs).

- **Remote MCP Discovery Endpoint (public, no token required):** `https://taivps.net/mcp`
- **Server Card:** `https://taivps.net/.well-known/mcp/server-card.json`
- **Workflow Template Library (500+ free JSON templates):** `https://taivps.net/n8n-templates`
- **Free Online Proxy Checker:** `https://taivps.net/kiem-tra-proxy`
- **Full REST API Documentation:** `https://taivps.net/api-docs`

---

## Requirements

- **Node.js 18+** (uses built-in `fetch` and `node:readline`, zero external runtime dependencies)
- A TaiVPS API Token from [https://taivps.net/user-profile](https://taivps.net/user-profile)

## Quick Configuration (Claude Desktop / Cursor / Windsurf)

Add this block to `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "taivps": {
      "command": "npx",
      "args": ["-y", "taivps-mcp-server"],
      "env": {
        "TAIVPS_API_TOKEN": "YOUR_API_TOKEN_FROM_USER_PROFILE",
        "TAIVPS_API_BASE": "https://taivps.net/api/v19"
      }
    }
  }
}
```

### Remote MCP (Public Discovery, No Token Needed)

```json
{
  "mcpServers": {
    "taivps-remote": {
      "url": "https://taivps.net/mcp",
      "transport": "streamable-http"
    }
  }
}
```

## Available Tools

| Tool Name | Purpose |
| :--- | :--- |
| `taivps_account_balance` | Fetch authenticated account profile and wallet balance (VND) |
| `taivps_list_vps_packages` | List available Cloud VPS plans, specs, and billing cycles |
| `taivps_list_vps_orders` | List VPS instances owned by the authenticated account |
| `taivps_list_proxy_packages` | List Vietnam static IPv4 HTTP/HTTPS & SOCKS5 Proxy packages |
| `taivps_list_proxy_orders` | List active or expired Proxy orders |
| `taivps_list_n8n_packages` | List Managed n8n & Remote MCP HTTPS VPS packages |
| `taivps_search_n8n_templates` | Search the 500+ ready-to-import n8n & MCP workflow templates |
| `taivps_check_domain` | Check domain registration availability and pricing |
| `taivps_list_tickets` | List support tickets and their current status |
| `taivps_create_ticket` | Open a new technical support ticket |

## Security Notes

- Store `TAIVPS_API_TOKEN` only in local environment variables or a secret manager.
- Never commit API tokens to public repositories.
- All requests are sent directly over HTTPS to `https://taivps.net/api/v19`.

---

## Hướng dẫn nhanh (Tiếng Việt)

1. Đăng nhập [TaiVPS](https://taivps.net/user-profile) và sao chép **API Token**.
2. Thêm cấu hình JSON ở trên vào Claude Desktop, Cursor hoặc Windsurf.
3. Khởi động lại ứng dụng AI để nạp đầy đủ 10 công cụ quản lý Cloud VPS, Proxy Việt Nam, Managed n8n, kho template, tên miền và ticket.
4. Xem hướng dẫn đầy đủ tại [https://taivps.net/mcp-server](https://taivps.net/mcp-server) và [https://taivps.net/api-docs](https://taivps.net/api-docs).

## License

MIT
