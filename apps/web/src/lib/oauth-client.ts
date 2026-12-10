import { oauthProviderClient } from "@better-auth/oauth-provider/client"
import { adminClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"
import { getBaseUrl } from "@/lib/base-url"

// Auth client of the /oauth pages, where the admin signs in and approves an
// MCP client (Claude). The oauth-provider plugin sends the signed query of the
// page with each request so better-auth can resume the authorization, so it is
// kept out of the app-wide authClient.
export const oauthClient = createAuthClient({
  baseURL: getBaseUrl(),
  plugins: [adminClient(), oauthProviderClient()],
})
