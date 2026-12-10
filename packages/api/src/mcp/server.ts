import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { MCP_SERVER_NAME } from "./constants"
import { registerTools } from "./tools"

const INSTRUCTIONS = `Admin tools for the Sipdex drinks catalogue.
To add a drink: check list_drinks that it is not there yet, find its brand with list_brands (create_brand if missing) and its countries with list_countries (create_country if missing), then call create_drink.
Images are given as public PNG or JPEG URLs of at most 5 MB.`

// Stateless Streamable HTTP (no sessionIdGenerator): every request gets its
// own server and transport, which suits Workers (no session to keep between requests).
export const handleMcpRequest = async (request: Request) => {
  const server = new McpServer(
    { name: MCP_SERVER_NAME, version: "1.0.0" },
    { instructions: INSTRUCTIONS },
  )

  registerTools(server)

  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
  })

  await server.connect(transport)

  return transport.handleRequest(request)
}
