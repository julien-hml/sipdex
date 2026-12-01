import { defineCloudflareConfig } from "@opennextjs/cloudflare"

// Next.js on Cloudflare Workers (wrangler.jsonc). No incremental cache: the
// pages fetch their data from the API on each request.
export default defineCloudflareConfig()
