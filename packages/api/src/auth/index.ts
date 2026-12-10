import { expo } from "@better-auth/expo"
import { mcp } from "@better-auth/mcp"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { createAuthMiddleware } from "better-auth/api"
import { admin as adminPlugin, jwt } from "better-auth/plugins"
import { db } from "../db"
import * as authSchema from "../db/schema/auth"
import * as oauthSchema from "../db/schema/oauth"
import * as oauthTokensSchema from "../db/schema/oauth-tokens"
import { env } from "../env"
import { MCP_RESOURCE } from "../mcp/constants"
import { ac, admin, user } from "./permissions"

const ADMIN_ROLES = ["admin"] as const
const ROLES = ["user", "admin"] as const
const DEFAULT_ROLE = "user" as const

// The mobile app scheme comes from env (MOBILE_ORIGIN). The `exp://` origins
// cover the Expo dev client / Expo Go during development.
const MOBILE_ORIGINS = [
  env.MOBILE_ORIGIN,
  ...(process.env.NODE_ENV === "production" ? [] : ["exp://", "exp://**"]),
]

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [...env.TRUSTED_ORIGINS, ...MOBILE_ORIGINS],

  hooks: {
    // eslint-disable-next-line require-await, consistent-return
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path.startsWith("/sign-up")) {
        return ctx.json({ result: true })
      }
    }),
  },

  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema: { ...authSchema, ...oauthSchema, ...oauthTokensSchema },
  }),

  advanced: {
    database: {
      generateId: false,
    },
  },

  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    requireEmailVerification: false,
  },

  // The JWT plugin only signs the MCP access tokens: its own /token route and
  // set-auth-jwt header are not used by the apps.
  disabledPaths: ["/token"],

  plugins: [
    expo(),
    jwt({
      disableSettingJwtHeader: true,
      // Pluralised by the adapter to the `jwks` table (src/db/schema/oauth.ts).
      schema: { jwks: { modelName: "jwk" } },
    }),
    // OAuth 2.1 provider for the admin MCP server (src/mcp): Claude registers
    // itself (dynamic client registration), the admin signs in and approves it
    // on the web app, and the access token is bound to MCP_RESOURCE.
    mcp({
      resource: MCP_RESOURCE,
      loginPage: `${env.WEB_URL}/oauth/sign-in`,
      consentPage: `${env.WEB_URL}/oauth/consent`,
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
    }),
    adminPlugin({
      defaultRole: DEFAULT_ROLE,
      adminRoles: [...ADMIN_ROLES],
      ac,
      roles: {
        user,
        admin,
      },
    }),
  ],

  user: {
    additionalFields: {
      role: {
        type: [...ROLES],
        defaultValue: DEFAULT_ROLE,
        required: true,
      },
    },
  },
})
