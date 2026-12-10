import type { Role } from "../src/types/user"

export const USER_SEED: {
  name: string
  email: string
  password: string
  role: Role
}[] = [
  {
    name: "Admin",
    email: "admin@sipdex.io",
    password: "Password123!",
    role: "admin",
  },
  {
    name: "User",
    email: "user@sipdex.io",
    password: "Password123!",
    role: "user",
  },
]
