import { env } from "../env"

export const MCP_PATH = "/api/mcp"

// RFC 8707 resource identifier of the MCP server: access tokens issued for
// Claude are audience-bound to it.
export const MCP_RESOURCE = `${env.BASE_URL}${MCP_PATH}`

export const MCP_SERVER_NAME = "sipdex-admin"
