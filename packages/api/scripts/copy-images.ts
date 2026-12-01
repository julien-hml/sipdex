// Copies every object of the SOURCE_S3_* bucket into the S3_* one (R2), under
// the same keys: the database stores keys, so the images keep working once
// S3_PUBLIC_URL points at the new bucket (scripts/setup-deploy.sh). Objects
// already in the target are skipped, so it can be run again.
import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import "dotenv/config"
import { logger } from "../src/lib/logger/logger"

const required = (name: string) => {
  const value = process.env[name]

  if (!value) {
    throw new Error(`${name} is required`)
  }

  return value
}

const client = (prefix: string) =>
  new S3Client({
    region: "auto",
    endpoint: required(`${prefix}S3_URL`),
    forcePathStyle: true,
    credentials: {
      accessKeyId: required(`${prefix}S3_ACCESS_KEY_ID`),
      secretAccessKey: required(`${prefix}S3_SECRET_ACCESS_KEY`),
    },
  })

const source = client("SOURCE_")
const target = client("")
const sourceBucket = required("SOURCE_S3_BUCKET_NAME")
const targetBucket = required("S3_BUCKET_NAME")

const exists = async (key: string) => {
  try {
    await target.send(new HeadObjectCommand({ Bucket: targetBucket, Key: key }))

    return true
  } catch {
    return false
  }
}

const copy = async (key: string) => {
  const object = await source.send(
    new GetObjectCommand({ Bucket: sourceBucket, Key: key }),
  )

  if (!object.Body) {
    throw new Error(`${key} has no body`)
  }

  await target.send(
    new PutObjectCommand({
      Bucket: targetBucket,
      Key: key,
      ContentType: object.ContentType,
      Body: await object.Body.transformToByteArray(),
    }),
  )
}

// Every key of the source bucket, one page (1000 keys) at a time.
const listKeys = async (token?: string): Promise<string[]> => {
  const page = await source.send(
    new ListObjectsV2Command({
      Bucket: sourceBucket,
      ContinuationToken: token,
    }),
  )
  const keys = (page.Contents ?? []).flatMap(({ Key: key }) =>
    key ? [key] : [],
  )

  return page.NextContinuationToken
    ? [...keys, ...(await listKeys(page.NextContinuationToken))]
    : keys
}

let copied = 0
let skipped = 0

for (const key of await listKeys()) {
  // eslint-disable-next-line no-await-in-loop
  if (await exists(key)) {
    skipped += 1
  } else {
    // eslint-disable-next-line no-await-in-loop
    await copy(key)
    copied += 1
    logger.info(`copied ${key}`)
  }
}

logger.info(`${copied} images copied, ${skipped} already there`)
