import { Queue } from 'bullmq'
import IORedis from 'ioredis'

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379'

export const redisConnection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
})

// BullMQ bundles its own ioredis — pass raw options to avoid version mismatch
function parseRedisUrl(url: string) {
  try {
    const parsed = new URL(url)
    return {
      host: parsed.hostname || 'localhost',
      port: parseInt(parsed.port || '6379', 10),
      password: parsed.password || undefined,
      db: parsed.pathname ? parseInt(parsed.pathname.slice(1) || '0', 10) : 0,
      maxRetriesPerRequest: null as null,
    }
  } catch {
    return { host: 'localhost', port: 6379, maxRetriesPerRequest: null as null }
  }
}

const bullConnection = parseRedisUrl(redisUrl)

export interface EmailJob {
  to: string | string[]
  subject: string
  html: string
  from?: string
}

export interface AiJob {
  type: 'meeting_summary' | 'meeting_prep' | 'investor_update' | 'linkedin_draft' | 'email_sequence'
  orgId: string
  entityId: string
  variables: Record<string, unknown>
}

export interface AnalyticsJob {
  type: 'tracking_rollup' | 'activity_digest'
  orgId: string
  entityId?: string
}

export const emailQueue = new Queue<EmailJob>('email', { connection: bullConnection })
export const aiQueue = new Queue<AiJob>('ai-processing', { connection: bullConnection })
export const analyticsQueue = new Queue<AnalyticsJob>('analytics', { connection: bullConnection })

export async function addEmailJob(data: EmailJob) {
  return emailQueue.add('send-email', data, { attempts: 3, backoff: { type: 'exponential', delay: 2000 } })
}

export async function addAiJob(data: AiJob) {
  return aiQueue.add(`${data.type}-${data.entityId}`, data, { attempts: 2 })
}

export async function addAnalyticsJob(data: AnalyticsJob) {
  return analyticsQueue.add(data.type, data, { attempts: 3 })
}
