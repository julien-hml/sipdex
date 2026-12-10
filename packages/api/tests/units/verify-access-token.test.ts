import { type JWTPayload, SignJWT, exportJWK, generateKeyPair } from "jose"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { auth } from "../../src/auth"
import { MCP_RESOURCE } from "../../src/mcp/constants"
import { verifyMcpAccessToken } from "../../src/mcp/verify-access-token"

const ISSUER = "http://localhost:3000/api/auth"
const KID = "test-key"

vi.mock("../../src/auth", () => ({
  auth: {
    $context: Promise.resolve({ baseURL: "http://localhost:3000/api/auth" }),
    api: { getJwks: vi.fn() },
  },
}))

const { privateKey, publicKey } = await generateKeyPair("EdDSA", {
  extractable: true,
})
const publicJwk = { ...(await exportJWK(publicKey)), kid: KID, alg: "EdDSA" }

const sign = (
  claims: JWTPayload = {},
  { typ = "at+jwt", audience = MCP_RESOURCE } = {},
) =>
  new SignJWT({ azp: "client", ...claims })
    .setProtectedHeader({ alg: "EdDSA", kid: KID, typ })
    .setSubject("user-id")
    .setIssuer(ISSUER)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey)

const requestWith = (authorization?: string) =>
  new Request(MCP_RESOURCE, {
    method: "POST",
    headers: authorization ? { authorization } : {},
  })

describe("verifyMcpAccessToken", () => {
  beforeEach(() => {
    vi.mocked(auth.api.getJwks).mockResolvedValue({ keys: [publicJwk] })
  })

  it("returns the claims of a valid token", async () => {
    const token = await sign()

    const claims = await verifyMcpAccessToken(requestWith(`Bearer ${token}`))

    expect(claims).toMatchObject({ sub: "user-id", azp: "client" })
  })

  it("rejects a request without a bearer token", async () => {
    expect(await verifyMcpAccessToken(requestWith())).toBeNull()
    expect(await verifyMcpAccessToken(requestWith("Basic abc"))).toBeNull()
  })

  it("rejects a token for another audience", async () => {
    const token = await sign({}, { audience: `${ISSUER}/oauth2/userinfo` })

    expect(
      await verifyMcpAccessToken(requestWith(`Bearer ${token}`)),
    ).toBeNull()
  })

  it("rejects a token that is not an access token", async () => {
    const token = await sign({}, { typ: "JWT" })

    expect(
      await verifyMcpAccessToken(requestWith(`Bearer ${token}`)),
    ).toBeNull()
  })

  it("rejects a sender-constrained (DPoP) token", async () => {
    const token = await sign({ cnf: { jkt: "thumbprint" } })

    expect(
      await verifyMcpAccessToken(requestWith(`Bearer ${token}`)),
    ).toBeNull()
  })

  it("rejects a malformed token", async () => {
    expect(
      await verifyMcpAccessToken(requestWith("Bearer not.a.jwt")),
    ).toBeNull()
  })
})
