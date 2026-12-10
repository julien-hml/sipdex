import "dotenv/config"
import { z } from "zod"
import { logger } from "./lib/logger/logger"

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  BASE_URL: z.url().default("http://localhost:3000"),
  IS_TEST: z.coerce.boolean().default(false),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DATABASE_URL_TEST: z.string().optional(),

  BETTER_AUTH_SECRET: z.string().min(1, "BETTER_AUTH_SECRET is required"),
  BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
  TRUSTED_ORIGINS: z
    .string()
    .default("http://localhost:3000")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  MOBILE_ORIGIN: z.string(),
  // Public URL of the web app: the MCP OAuth flow sends the admin there to
  // sign in and approve Claude (apps/web/src/app/oauth).
  WEB_URL: z.url().default("http://localhost:3001"),

  S3_URL: z.url(),
  S3_BUCKET_NAME: z.string(),
  S3_ACCESS_KEY_ID: z.string(),
  S3_SECRET_ACCESS_KEY: z.string(),
  S3_PUBLIC_URL: z.string().endsWith("/"),
  // Folder new uploads go to, e.g. `preview/` on PR previews so they stay
  // apart from production's images in the shared bucket. Stored keys carry
  // it, so reading images is unaffected.
  S3_KEY_PREFIX: z
    .string()
    .regex(/^(?:[\w-]+\/)*$/u, "S3_KEY_PREFIX must be empty or end with /")
    .default(""),
})

const parsed = envSchema.safeParse({
  ...process.env,
  IS_TEST: process.env.NODE_ENV === "test",
})

if (!parsed.success) {
  logger.fatal(
    { error: z.treeifyError(parsed.error) },
    "❌ Invalid environment configuration",
  )
  process.exit(1)
}

export const env = parsed.data
