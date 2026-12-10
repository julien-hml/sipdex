import type { ERROR_RESPONSES } from "../http/constants"

type ErrorName = keyof typeof ERROR_RESPONSES

// Outcome of an operation shared by the REST routes and the MCP tools: each
// caller turns a failure into its own response (HTTP error, tool error).
export type Result<T> =
  { ok: true; data: T } | { ok: false; error: ErrorName; message: string }

export const success = <T>(data: T): Result<T> => ({ ok: true, data })

export const failure = <T = never>(
  error: ErrorName,
  message: string,
): Result<T> => ({ ok: false, error, message })
