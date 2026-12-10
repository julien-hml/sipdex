import { faker } from "@faker-js/faker"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createApp } from "../../src/app"
import { auth } from "../../src/auth"
import { getBrands } from "../../src/lib/brands/get-brands"
import { createCountry } from "../../src/lib/countries/create-country"
import { verifyMcpAccessToken } from "../../src/mcp/verify-access-token"
import { buildPermissionResult } from "./helpers/auth"

vi.mock("../../src/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
      userHasPermission: vi.fn(),
    },
    handler: vi.fn(),
  },
}))

vi.mock("../../src/mcp/verify-access-token")
vi.mock("../../src/lib/brands/get-brands")
vi.mock("../../src/lib/countries/create-country")

const app = createApp()

let requestId = 0

const postMcp = (method: string, params: Record<string, unknown> = {}) => {
  requestId += 1

  return app.request("/api/mcp", {
    method: "POST",
    headers: {
      authorization: "Bearer token",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-06-18",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: requestId, method, params }),
  })
}

const callTool = async (name: string, args: Record<string, unknown>) => {
  const response = await postMcp("tools/call", { name, arguments: args })
  const body = (await response.json()) as {
    result: { content: { text: string }[]; isError?: boolean }
  }

  return body.result
}

describe("MCP route", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(verifyMcpAccessToken).mockResolvedValue({
      sub: faker.string.uuid(),
    })
    vi.mocked(auth.api.userHasPermission).mockResolvedValue(
      buildPermissionResult(true),
    )
  })

  it("challenges requests without a valid token", async () => {
    vi.mocked(verifyMcpAccessToken).mockResolvedValue(null)

    const response = await postMcp("tools/list")

    expect(response.status).toBe(401)
    expect(response.headers.get("www-authenticate")).toBe(
      'Bearer resource_metadata="http://localhost:3000/.well-known/oauth-protected-resource/api/mcp"',
    )
  })

  it("refuses users without the admin permissions", async () => {
    vi.mocked(auth.api.userHasPermission).mockResolvedValue(
      buildPermissionResult(false),
    )

    const response = await postMcp("tools/list")

    expect(response.status).toBe(403)
    expect(auth.api.userHasPermission).toHaveBeenCalledWith({
      body: {
        userId: expect.any(String) as string,
        permissions: {
          drinks: ["create"],
          brands: ["create"],
          countries: ["create"],
        },
      },
    })
  })

  it("lists the admin tools", async () => {
    const response = await postMcp("tools/list")
    const body = (await response.json()) as {
      result: { tools: { name: string }[] }
    }

    expect(response.status).toBe(200)
    expect(body.result.tools.map((tool) => tool.name)).toEqual([
      "list_brands",
      "list_countries",
      "list_drinks",
      "create_country",
      "create_brand",
      "create_drink",
    ])
  })

  it("lists the brands", async () => {
    const brand = {
      id: faker.string.uuid(),
      name: "Fanta",
      logoUrl: faker.internet.url(),
    }

    vi.mocked(getBrands).mockResolvedValue([brand])

    const result = await callTool("list_brands", {})

    expect(JSON.parse(result.content[0].text)).toEqual([brand])
  })

  it("creates a country", async () => {
    vi.mocked(createCountry).mockResolvedValue({
      id: faker.string.uuid(),
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      name: "France",
      code: "FR",
    })

    const result = await callTool("create_country", { name: "fr" })

    expect(result.isError).toBeUndefined()
    expect(createCountry).toHaveBeenCalledWith({ name: "France", code: "FR" })
  })

  it("reports a failed creation as a tool error", async () => {
    const result = await callTool("create_country", { name: "Narnia" })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toBe('"Narnia" is not a recognised country')
    expect(createCountry).not.toHaveBeenCalled()
  })

  it("rejects invalid tool arguments", async () => {
    const result = await callTool("create_drink", {
      flavour: "Grape",
      brandId: "not-a-uuid",
      countryCodes: [],
      imageUrl: "nope",
    })

    expect(result.isError).toBe(true)
  })
})
