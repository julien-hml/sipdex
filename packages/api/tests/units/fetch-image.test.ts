import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fetchImage } from "../../src/lib/images/fetch-image"
import { MAXIMUM_FILE_SIZE } from "../../src/lib/storage/constants"

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47])

const mockFetch = vi.fn<typeof fetch>()

type Body = ConstructorParameters<typeof Response>[0]

const respond = (body: Body, headers: Record<string, string>) =>
  mockFetch.mockResolvedValue(new Response(body, { headers }))

describe("fetchImage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    mockFetch.mockReset()
  })

  it("returns the downloaded image as a file", async () => {
    respond(PNG_BYTES, { "content-type": "image/png" })

    const result = await fetchImage("https://example.com/logo.png", "fanta")

    expect(result.ok).toBe(true)

    if (result.ok) {
      expect(result.data.name).toBe("fanta")
      expect(result.data.type).toBe("image/png")
      expect(result.data.size).toBe(PNG_BYTES.byteLength)
    }
  })

  it("accepts a content type with parameters", async () => {
    respond(PNG_BYTES, { "content-type": "image/jpeg; charset=binary" })

    const result = await fetchImage("https://example.com/a.jpg", "a")

    expect(result.ok).toBe(true)
  })

  it.each(["not a url", "ftp://example.com/a.png", "file:///etc/passwd"])(
    "rejects %s without fetching it",
    async (url) => {
      const result = await fetchImage(url, "a")

      expect(result).toMatchObject({ ok: false, error: "badRequest" })
      expect(mockFetch).not.toHaveBeenCalled()
    },
  )

  it("rejects an HTTP error", async () => {
    mockFetch.mockResolvedValue(new Response(null, { status: 404 }))

    const result = await fetchImage("https://example.com/missing.png", "a")

    expect(result).toMatchObject({
      ok: false,
      message: "Could not download https://example.com/missing.png (HTTP 404)",
    })
  })

  it("rejects a network failure", async () => {
    mockFetch.mockRejectedValue(new TypeError("fetch failed"))

    const result = await fetchImage("https://example.com/a.png", "a")

    expect(result).toMatchObject({ ok: false, error: "badRequest" })
  })

  it("rejects a file that is not a PNG or JPEG", async () => {
    respond("hello", { "content-type": "text/plain" })

    const result = await fetchImage("https://example.com/a.txt", "a")

    expect(result).toMatchObject({ ok: false, error: "badRequest" })
  })

  it("rejects an announced oversized file", async () => {
    respond(PNG_BYTES, {
      "content-type": "image/png",
      "content-length": String(MAXIMUM_FILE_SIZE + 1),
    })

    const result = await fetchImage("https://example.com/big.png", "a")

    expect(result).toMatchObject({ ok: false, error: "badRequest" })
  })

  it("rejects an oversized file without a content length", async () => {
    respond(new Uint8Array(MAXIMUM_FILE_SIZE + 1), {
      "content-type": "image/png",
    })

    const result = await fetchImage("https://example.com/big.png", "a")

    expect(result).toMatchObject({ ok: false, error: "badRequest" })
  })
})
