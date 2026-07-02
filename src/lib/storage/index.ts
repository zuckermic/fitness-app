import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { nanoid } from 'nanoid'

export const s3 = new S3Client({
  region: process.env.AWS_REGION ?? 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '',
  },
})

const BUCKET = process.env.S3_BUCKET_NAME ?? 'founderos-files'
const CDN = process.env.CLOUDFRONT_DOMAIN ?? ''

export function getPublicUrl(key: string): string {
  if (CDN) return `https://${CDN}/${key}`
  return `https://${BUCKET}.s3.${process.env.AWS_REGION ?? 'us-east-1'}.amazonaws.com/${key}`
}

export function generateFileKey(orgId: string, folder: string, filename: string): string {
  const ext = filename.split('.').pop()
  return `${orgId}/${folder}/${nanoid(12)}.${ext}`
}

export async function uploadFile({
  key,
  body,
  contentType,
  metadata,
}: {
  key: string
  body: Buffer | Uint8Array | ReadableStream
  contentType: string
  metadata?: Record<string, string>
}): Promise<{ key: string; url: string }> {
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      Metadata: metadata,
    })
  )
  return { key, url: getPublicUrl(key) }
}

export async function getSignedDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn })
}

export async function deleteFile(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }))
}
