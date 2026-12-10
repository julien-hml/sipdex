// Gives a pull request a fresh copy of the PARENT Neon branch: creates its
// branch on the first push, resets it to PARENT's current state on later ones.
// Writes the connection strings to $GITHUB_OUTPUT as `db_url` and
// `db_pooled_url`. Talks to the Neon API directly so that errors are printed
// with Neon's own message.
import { appendFileSync } from "node:fs"
import { setTimeout as sleep } from "node:timers/promises"

const { NEON_API_KEY, NEON_PROJECT_ID, PARENT, BRANCH, GITHUB_OUTPUT } =
  process.env
const base = `https://console.neon.tech/api/v2/projects/${NEON_PROJECT_ID}`
const POLL_MS = 2000
const MAX_POLLS = 90

const fail = (message) => {
  console.error(`::error::${message}`)
  process.exit(1)
}

const neon = async (path, init = {}) => {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${NEON_API_KEY}`,
      "content-type": "application/json",
      accept: "application/json",
    },
  })
  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (/expiration/u.test(body.message ?? "")) {
      console.error(
        `::error::Remove the expiration date of the Neon branch "${PARENT}" (Neon console → Branches → ${PARENT}).`,
      )
    }

    fail(
      `Neon API ${init.method ?? "GET"} ${path} → ${response.status}: ${body.message ?? JSON.stringify(body)}`,
    )
  }

  return body
}

// Branch creation and restores run as operations: migrations must wait for
// them before connecting.
const waitFor = async (operations = []) => {
  for (const { id } of operations) {
    for (let poll = 0; ; poll += 1) {
      // eslint-disable-next-line no-await-in-loop
      const { operation } = await neon(`/operations/${id}`)

      if (operation.status === "finished" || operation.status === "skipped") {
        break
      }
      if (["failed", "error", "cancelled"].includes(operation.status)) {
        fail(`Neon operation ${operation.action} ${operation.status}.`)
      }
      if (poll >= MAX_POLLS) {
        fail(`Neon operation ${operation.action} still ${operation.status}.`)
      }
      // eslint-disable-next-line no-await-in-loop
      await sleep(POLL_MS)
    }
  }
}

const { branches } = await neon("/branches")
const parent = branches.find((branch) => branch.name === PARENT)

if (!parent) {
  fail(
    `No Neon branch named "${PARENT}" to copy previews from (see docs/deploy.md).`,
  )
}

let branch = branches.find((candidate) => candidate.name === BRANCH)

if (branch) {
  // Same branch and endpoint (so the same connection strings), PARENT's data.
  const { operations } = await neon(`/branches/${branch.id}/restore`, {
    method: "POST",
    body: JSON.stringify({ source_branch_id: parent.id }),
  })
  await waitFor(operations)
  console.log(`Reset Neon branch ${BRANCH} (${branch.id}) to ${PARENT}`)
} else {
  const response = await neon("/branches", {
    method: "POST",
    body: JSON.stringify({
      branch: { name: BRANCH, parent_id: parent.id },
      endpoints: [{ type: "read_write" }],
    }),
  })
  branch = response.branch
  await waitFor(response.operations)
  console.log(`Created Neon branch ${BRANCH} (${branch.id}) from ${PARENT}`)
}

// The branch inherits the parent's databases and roles: use the first one.
const { databases } = await neon(`/branches/${branch.id}/databases`)
const database = databases[0] ?? fail("The preview branch has no database.")
const query = new URLSearchParams({
  branch_id: branch.id,
  database_name: database.name,
  role_name: database.owner_name,
})
const { uri } = await neon(`/connection_uri?${query}`)
query.set("pooled", "true")
const { uri: pooledUri } = await neon(`/connection_uri?${query}`)

// Migrations use the direct connection, the Workers the pooler
// (each invocation opens its own connections).
console.log(`::add-mask::${uri}`)
console.log(`::add-mask::${pooledUri}`)
appendFileSync(GITHUB_OUTPUT, `db_url=${uri}\ndb_pooled_url=${pooledUri}\n`)
