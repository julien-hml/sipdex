import { Hono } from "hono"
import { auth } from "../auth"
import { env } from "../env"
import { MCP_PATH } from "../mcp/constants"
import { handleMcpRequest } from "../mcp/server"
import { verifyMcpAccessToken } from "../mcp/verify-access-token"
import type { AppEnv } from "../types/http"

// RFC 9728 metadata, served by the better-auth mcp plugin (src/app.ts).
const RESOURCE_METADATA_URL = `${env.BASE_URL}/.well-known/oauth-protected-resource${MCP_PATH}`

const JSON_RPC_SERVER_ERROR = -32_000

const jsonRpcError = (
  message: string,
  status: 401 | 403,
  headers: Record<string, string> = {},
) =>
  Response.json(
    {
      jsonrpc: "2.0",
      error: { code: JSON_RPC_SERVER_ERROR, message },
      id: null,
    },
    { status, headers },
  )

// Admin MCP server (src/mcp). Claude authenticates with an OAuth access token
// from the better-auth mcp plugin; an unauthenticated request gets the
// WWW-Authenticate challenge that starts that flow.
export const mcpRoutes = new Hono<AppEnv>().all("/", async ({ req }) => {
  const claims = await verifyMcpAccessToken(req.raw)

  if (!claims?.sub) {
    return jsonRpcError("Unauthorized", 401, {
      "WWW-Authenticate": `Bearer resource_metadata="${RESOURCE_METADATA_URL}"`,
    })
  }

  const { success } = await auth.api.userHasPermission({
    body: {
      userId: claims.sub,
      permissions: {
        drinks: ["create"],
        brands: ["create"],
        countries: ["create"],
      },
    },
  })

  if (!success) {
    return jsonRpcError("The Sipdex admin role is required", 403)
  }

  return handleMcpRequest(req.raw)
})
