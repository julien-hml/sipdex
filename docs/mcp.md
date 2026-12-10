# Admin MCP server

The API serves an [MCP](https://modelcontextprotocol.io) server at `/api/mcp`.
An admin connects it to Claude once, then asks Claude in plain words to add
drinks, brands and countries.

## Tools

| Tool             | What it does                                                 |
| ---------------- | ------------------------------------------------------------ |
| `list_brands`    | Brands with their id                                         |
| `list_countries` | Countries with their ISO code                                |
| `list_drinks`    | Drinks (flavour, brand, country codes)                       |
| `create_country` | Adds a country from its name or ISO code                     |
| `create_brand`   | Adds a brand; its logo is given as an image URL              |
| `create_drink`   | Adds a drink to a brand, with its countries and an image URL |

They run the same checks as the REST routes (duplicates, unknown country,
missing brand). Images are downloaded by the API from a public http(s) URL and
must be PNG or JPEG files of at most 5 MB.

## Connecting Claude

1. In Claude (claude.ai, Claude Desktop or Claude Code), add a custom connector
   with the URL `<API URL>/api/mcp`, e.g.
   `https://sipdex-api.<subdomain>.workers.dev/api/mcp`. In Claude Code:
   `claude mcp add --transport http sipdex <API URL>/api/mcp`.
2. Claude opens the Sipdex web app: sign in with an admin account, then select
   **Allow**.
3. The tools are now available in Claude.

Only users with the `admin` role can use the tools: other accounts can approve
Claude, but every call they make is refused with a 403.

## How it works

- **Authorization**: better-auth's `mcp` plugin (an OAuth 2.1 provider) and
  `jwt` plugin, in `packages/api/src/auth`. Claude discovers it through
  `/.well-known/oauth-protected-resource/api/mcp` and
  `/.well-known/oauth-authorization-server/api/auth`, registers itself (dynamic
  client registration), and signs the admin in on the web app (`WEB_URL`):
  `/oauth/sign-in` and `/oauth/consent`.
- **Tokens**: JWT access tokens bound to `<BASE_URL>/api/mcp`. The route
  (`src/routes/mcp.ts`) checks them against the JWKS in-process, since a
  Worker cannot fetch its own URL, then checks the admin permissions.
- **Server**: stateless Streamable HTTP (`src/mcp`), one server per request.
- **Tables**: `jwks` and the `oauth_*` tables (migration
  `0002_oauth_provider`).

`WEB_URL` must be set on the API (the deploy script sets it to the web app's
URL).
