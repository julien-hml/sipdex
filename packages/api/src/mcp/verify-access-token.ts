import { verifyJwsAccessToken } from "better-auth/oauth2"
import type { JWTPayload } from "jose"
import { auth } from "../auth"
import { MCP_RESOURCE } from "./constants"

const BEARER_PREFIX = "bearer "

// Cache key for the JWKS read below (same TTL and kid-miss refetch rules as a
// JWKS URL).
const jwksCacheKey = {}

const readBearerToken = (request: Request) => {
  const header = request.headers.get("authorization")

  if (!header?.toLowerCase().startsWith(BEARER_PREFIX)) {
    return null
  }

  return header.slice(BEARER_PREFIX.length).trim() || null
}

// Verifies the OAuth access token of an MCP request: a JWT signed by this
// API's better-auth (jwt plugin), issued by it and bound to MCP_RESOURCE.
// The keys are read in-process rather than from the /jwks URL, since a Worker
// cannot fetch its own URL. Returns null when the request is not authorized.
export const verifyMcpAccessToken = async (
  request: Request,
): Promise<JWTPayload | null> => {
  const token = readBearerToken(request)

  if (!token) {
    return null
  }

  const { baseURL } = await auth.$context

  try {
    const payload = await verifyJwsAccessToken(token, {
      jwksFetch: () => auth.api.getJwks(),
      jwksCacheKey,
      verifyOptions: {
        issuer: baseURL,
        audience: MCP_RESOURCE,
        typ: "at+jwt",
        requiredClaims: ["sub", "azp"],
      },
    })

    // Sender-constrained (DPoP) tokens need the proof checked as well, which
    // this server does not do: only plain bearer tokens are accepted.
    if (payload.cnf) {
      return null
    }

    return payload
  } catch {
    return null
  }
}
