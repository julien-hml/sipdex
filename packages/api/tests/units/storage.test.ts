import type { PutObjectCommand } from "@aws-sdk/client-s3"
import { afterEach, describe, expect, it, vi } from "vitest"

const { send } = vi.hoisted(() => ({ send: vi.fn() }))

vi.mock("../../src/lib/storage/s3", () => ({ s3: { send } }))

const image = new File(["logo"], "logo.png", { type: "image/png" })

// The env is parsed once, when env.ts loads: reload storage after changing it.
const loadUploadImage = async () => {
  vi.resetModules()
  const { uploadImage } = await import("../../src/storage")

  return uploadImage
}

const sentKey = () => (send.mock.lastCall?.[0] as PutObjectCommand).input.Key

afterEach(() => {
  vi.unstubAllEnvs()
  send.mockReset()
})

describe("uploadImage", () => {
  it("stores the image under its folder", async () => {
    const uploadImage = await loadUploadImage()

    const key = await uploadImage({ image, folder: "brands", name: "fanta" })

    expect(key).toBe("brands/fanta")
    expect(sentKey()).toBe("brands/fanta")
  })

  it("puts uploads under S3_KEY_PREFIX, as on PR previews", async () => {
    vi.stubEnv("S3_KEY_PREFIX", "preview/")
    const uploadImage = await loadUploadImage()

    const key = await uploadImage({ image, folder: "brands", name: "fanta" })

    expect(key).toBe("preview/brands/fanta")
    expect(sentKey()).toBe("preview/brands/fanta")
  })
})
