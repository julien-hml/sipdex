import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import type { Result } from "../../lib/result/result"

export const toolResult = (data: unknown): CallToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
})

export const toolError = (message: string): CallToolResult => ({
  content: [{ type: "text", text: message }],
  isError: true,
})

export const fromResult = <T>(result: Result<T>) =>
  result.ok ? toolResult(result.data) : toolError(result.message)
