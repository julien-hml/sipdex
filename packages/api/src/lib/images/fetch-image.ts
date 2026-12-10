import { image } from "../../schemas/images"
import type { Image } from "../../types/images"
import { type Result, failure, success } from "../result/result"
import { MAXIMUM_FILE_SIZE } from "../storage/constants"

const FETCH_TIMEOUT_MS = 10_000

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"])

const INVALID_IMAGE = `The image must be a PNG or JPEG file of at most ${MAXIMUM_FILE_SIZE / 1_000_000} MB`

const parseUrl = (url: string) => {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

// A controller rather than AbortSignal.timeout(): the mobile app type-checks
// this package against React Native's lib, which lacks it.
const download = async (url: URL) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    return await fetch(url, { signal: controller.signal })
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

// Refuses an announced oversized body before reading it; the size of what is
// read is checked again by the image schema.
const readImage = async (response: Response, name: string) => {
  if (Number(response.headers.get("content-length")) > MAXIMUM_FILE_SIZE) {
    await response.body?.cancel()

    return null
  }

  const type = response.headers.get("content-type")?.split(";")[0].trim() ?? ""
  const bytes = new Uint8Array(await response.arrayBuffer())

  return image.safeParse(new File([bytes], name, { type })).data ?? null
}

// Downloads an image the MCP client points at (the tools take a URL where the
// REST API takes an upload) and checks it like an uploaded one: PNG or JPEG,
// at most MAXIMUM_FILE_SIZE.
export const fetchImage = async (
  url: string,
  name: string,
): Promise<Result<Image>> => {
  const parsed = parseUrl(url)

  if (!parsed || !ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return failure("badRequest", `"${url}" is not a valid http(s) URL`)
  }

  const response = await download(parsed)

  if (!response?.ok) {
    const status = response ? ` (HTTP ${response.status})` : ""

    return failure("badRequest", `Could not download ${url}${status}`)
  }

  const file = await readImage(response, name)

  return file ? success(file) : failure("badRequest", INVALID_IMAGE)
}
