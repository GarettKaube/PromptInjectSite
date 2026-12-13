import type { PgBoss } from 'pg-boss'
import { deletePreservedInjectionSession } from './kubernetes.ts'
import { OPENCODE_QUEUE_NAME } from './queueopencode.ts'
import { hasPendingOpenCodeSessionJobs } from './postgres.ts'

export async function cleanupPreservedSessionIfJobsFinished(
  boss: PgBoss,
  injectionId: string,
  currentJobId?: string,
): Promise<boolean> {
  const normalizedInjectionId = injectionId.toLowerCase()
  if (await hasPendingOpenCodeSessionJobs(normalizedInjectionId, currentJobId)) {
    console.info('[PgBoss] keeping preserved pod because PostgreSQL has queued or running jobs', {
      injectionId: normalizedInjectionId,
    })
    return false
  }

  const jobs = await boss.findJobs(OPENCODE_QUEUE_NAME, {
    data: { injectionId: normalizedInjectionId },
    limit: 100_000,
  })
  const hasOtherPendingJobs = jobs.some((job) =>
    job.id !== currentJobId
    && (job.state === 'created' || job.state === 'retry' || job.state === 'active'),
  )
  if (hasOtherPendingJobs) {
    console.info('[PgBoss] keeping preserved pod because jobs remain', {
      injectionId: normalizedInjectionId,
      pendingJobIds: jobs
        .filter((job) => job.id !== currentJobId
          && (job.state === 'created' || job.state === 'retry' || job.state === 'active'))
        .map((job) => job.id),
    })
    return false
  }

  return deletePreservedInjectionSession(normalizedInjectionId)
}
