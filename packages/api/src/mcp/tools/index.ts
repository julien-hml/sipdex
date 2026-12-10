import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { registerCreateTools } from "./create"
import { registerListTools } from "./list"

export const registerTools = (server: McpServer) => {
  registerListTools(server)
  registerCreateTools(server)
}
