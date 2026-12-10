import { failure, success } from "../result/result"
import { SQL_ERROR_CODES } from "../sql/constants"
import { getSqlErrorCode } from "../sql/get-sql-error-code"
import { createCountry } from "./create-country"
import { resolveCountry } from "./resolve-country"

export const addCountry = async (name: string) => {
  const resolved = resolveCountry(name)

  if (!resolved) {
    return failure("badRequest", `"${name}" is not a recognised country`)
  }

  try {
    return success(
      await createCountry({ name: resolved.name, code: resolved.code }),
    )
  } catch (err) {
    if (getSqlErrorCode(err) === SQL_ERROR_CODES.UNIQUE_VIOLATION) {
      return failure("conflict", `Country "${resolved.name}" already exists`)
    }

    throw err
  }
}
