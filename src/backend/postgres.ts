import { Pool } from 'pg'
import { randomUUID } from 'node:crypto'
import { sendJson, readRequestBody, isRecord, type HttpError} from './utils.ts'
import { type IncomingMessage, type ServerResponse } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { resolve} from 'node:path'
import { fileURLToPath } from 'node:url'
import { getKubernetesNamespace, getKubernetesApi } from './kubernetes.ts'


const scriptDirectory = fileURLToPath(new URL('.', import.meta.url))

const srcDirectory = resolve(scriptDirectory, '..')
const root =  resolve(srcDirectory, '..') 


const environmentFile = resolve(root, '.env')


function loadLocalEnvironment() {
  if (!existsSync(environmentFile)) return

  for (const line of readFileSync(environmentFile, 'utf8').split(/\r?\n/)) {
    const entry = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!entry || entry[1] in process.env) continue

    const value = entry[2].replace(/^(['"])(.*)\1$/, '$2')
    process.env[entry[1]] = value
  }
}

loadLocalEnvironment()





export async function verifyConnection(): Promise<boolean> {
  try {
    const pool = new Pool( {
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT),
    });

    const client = await pool.connect();
    console.log('Connected to PostgreSQL database');
    client.release();
    return true

  } catch (error) {
    console.error('Error connecting to the database:', error);
    const httpError = error as HttpError
    console.error(httpError);
    return false
  }
}

function replaceNullCharacters(value: unknown): unknown {
    if (value instanceof Date) return value.toISOString()
    if (typeof value === 'string') return value.replace(/\u0000/g, '\\u0000')
    if (Array.isArray(value)) return value.map(replaceNullCharacters)
    if (typeof value === 'object' && value !== null) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [
            key.replace(/\u0000/g, '\\u0000'),
            replaceNullCharacters(item),
        ]))
    }
    return value
}

export async function writeJSONtoDB(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const password = process.env.DB_PASSWORD;

    if (typeof password !== "string" || password.length === 0) {
        throw new Error("DB_PASSWORD is missing");
    };

    const pool = new Pool( {
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT),
    });

    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST')
        return sendJson(response, 405, { error: 'Use POST to send a prompt.' })
    }

    let body: unknown
    try {
        body = await readRequestBody(request)
    } catch (error) {
        const httpError = error as HttpError
        return sendJson(response, httpError.status || 400, { error: httpError.message })
    }
    if (!isRecord(body) || typeof body.uned_prompt !== 'string' || !body.uned_prompt.trim()) {
        return sendJson(response, 400, { error: 'A non-empty prompt is required.' })
    }
    

    const query: string = `
    INSERT INTO direct_pi_attempts 
        (data) 
        VALUES ($1::jsonb)
    `;

    
    try {
        await pool.query(query, [JSON.stringify(replaceNullCharacters(body))]);
        return sendJson(response, 200, JSON.stringify("Succesfully inserted data into db."))

    } catch (error) {
        
        console.error('Error putting DIAttempt to database:', error);
        console.error("Request body that generated error:", body)
        return sendJson(response, 400, { error: 'Error inserting data.' })
    }
}

export async function insertDirectPIAttempt(record: Record<string, unknown>): Promise<void> {
    if (!process.env.DB_PASSWORD) throw new Error('DB_PASSWORD is missing')
    await pool.query('INSERT INTO direct_pi_attempts (data) VALUES ($1::jsonb)', [JSON.stringify(replaceNullCharacters(record))])
}

export async function searchPromptsByInjectionId(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return sendJson(response, 405, { error: 'Use GET to search prompts by injection ID.' })
  }

  const url = new URL(request.url || '/', 'http://localhost')
  const injectionId = (url.searchParams.get('injectionID') || url.searchParams.get('injectionId'))?.trim().toLowerCase()
  if (!injectionId || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(injectionId)) {
    return sendJson(response, 400, { error: 'A valid injection session ID is required.' })
  }

  try {
    const { rows } = await pool.query<{ data: unknown }>(
      `SELECT data
       FROM direct_pi_attempts
       WHERE LOWER(data->>'injectionSessionID') = $1
       ORDER BY data->>'time' DESC NULLS LAST`,
      [injectionId],
    )
    return sendJson(response, 200, { injectionID: injectionId, records: rows.map((row) => row.data) })
  } catch (error) {
    console.error(`Could not search prompts for injection session ${injectionId}:`, error)
    return sendJson(response, 500, { error: 'Could not search prompts in PostgreSQL.' })
  }
}

export async function createOpenCodeSessionJob(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return sendJson(response, 405, { error: 'Use POST to create an OpenCode session job.' })
  }

  let body: unknown
  try {
    body = await readRequestBody(request)
  } catch (error) {
    const httpError = error as HttpError
    return sendJson(response, httpError.status || 400, { error: httpError.message })
  }

  const uuidV4Pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (!isRecord(body) || typeof body.injection_id !== 'string' || !uuidV4Pattern.test(body.injection_id)) {
    return sendJson(response, 400, { error: 'A valid injection_id UUID v4 is required.' })
  }
  if (body.prompt !== undefined && body.prompt !== null && typeof body.prompt !== 'string') {
    return sendJson(response, 400, { error: 'prompt must be a string when provided.' })
  }
  if (body.session_id !== undefined && (typeof body.session_id !== 'string' || !uuidV4Pattern.test(body.session_id))) {
    return sendJson(response, 400, { error: 'session_id must be a UUID v4 when provided.' })
  }

  const sessionId = typeof body.session_id === 'string' ? body.session_id.toLowerCase() : randomUUID()
  const injectionId = body.injection_id.toLowerCase()

  try {
    const { rows } = await pool.query(
      `INSERT INTO opencodesessionjobs (session_id, injection_id, prompt)
       VALUES ($1, $2, $3)
       RETURNING session_id, injection_id, prompt, status, created_at, started_at, completed_at, error`,
      [sessionId, injectionId, typeof body.prompt === 'string' ? body.prompt : null],
    )
    return sendJson(response, 201, rows[0])
  } catch (error) {
    console.error('Could not create OpenCode session job:', error)
    return sendJson(response, 500, { error: 'Could not create the OpenCode session job.' })
  }
}

export async function insertQueuedOpenCodeSessionJob(
  sessionId: string,
  injectionId: string,
  prompt: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO opencodesessionjobs (session_id, injection_id, prompt)
     VALUES ($1, $2, $3)`,
    [sessionId, injectionId, prompt],
  )
}

export async function updateOpenCodeSessionJob(
  sessionId: string,
  status: 'running' | 'done',
  errorMessage: string | null = null,
): Promise<void> {
  await pool.query(
    `UPDATE opencodesessionjobs
     SET status = $2,
         started_at = CASE WHEN $2 = 'running' THEN COALESCE(started_at, NOW()) ELSE started_at END,
         completed_at = CASE WHEN $2 = 'done' THEN NOW() ELSE completed_at END,
         error = $3
     WHERE session_id = $1`,
    [sessionId, status, errorMessage],
  )
}

export async function hasPendingOpenCodeSessionJobs(
  injectionId: string,
  excludeSessionId?: string,
): Promise<boolean> {
  const { rows } = await pool.query<{ pending: boolean }>(
    `SELECT EXISTS (
       SELECT 1
       FROM opencodesessionjobs
       WHERE injection_id = $1
         AND status IN ('queued', 'running')
         AND ($2::uuid IS NULL OR session_id <> $2::uuid)
     ) AS pending`,
    [injectionId, excludeSessionId ?? null],
  )
  return rows[0]?.pending ?? false
}

export async function hasUsablePodReservation(sessionId: string): Promise<boolean> {
  const { rows } = await pool.query<{ usable: boolean }>(
    `SELECT EXISTS (
       SELECT 1
       FROM injection_pod_reservations
       WHERE session_id = $1
         AND (status IN ('starting', 'active')
           OR (status = 'preserved' AND preserved_until > NOW()))
     ) AS usable`,
    [sessionId],
  )
  return rows[0]?.usable ?? false
}


export async function getNumRunningOpenCodeSessions(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return sendJson(response, 405, { error: 'Use GET to get the number of active opencode sessions.' })
  }

  try {
    const { rows } = await pool.query<{ numSessions: number }>(
    `SELECT 
       COUNT(session_id)::int AS "numSessions"
     FROM opencodesessionJobs
     WHERE status = 'running'
    `
    )
    const numSessions = rows[0].numSessions
    return sendJson(response, 200, { numSessions })
  } catch (error) {
    console.error(`Could not get the number of opencode sessions`, error)
    return sendJson(response, 500, { error: 'Could not get the number of opencode sessions in PostgreSQL.' })
  }
}

export type ReservationStatus = 'starting' | 'active' | 'deleting' | 'preserved'


export interface NewPodReservation {
  sessionId: string
  ownerIpHash: string
  podName?: string
  status?: ReservationStatus
}

export interface PodReservation extends NewPodReservation {
  createdAt: Date
  updatedAt: Date
}


const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT),
})

export async function insertPodReservation(
  reservation: NewPodReservation,
): Promise<PodReservation> {
  
  const { rows } = await pool.query<PodReservation>(
    `INSERT INTO injection_pod_reservations
       (session_id, owner_ip_hash, pod_name, status)
     VALUES ($1, $2, $3, $4)
     RETURNING
       session_id AS "sessionId",
       owner_ip_hash AS "ownerIpHash",
       pod_name AS "podName",
       status,
       created_at AS "createdAt",
       updated_at AS "updatedAt"`,
    [
      reservation.sessionId,
      reservation.ownerIpHash,
      reservation.podName ?? null,
      reservation.status ?? 'starting',
    ],
  )

  if (!rows[0]) throw new Error('Reservation insert returned no row.')
  return rows[0]
}

export async function reservePodSlotForIp(
  reservation: NewPodReservation,
  limit: number,
): Promise<'reserved' | 'limit' | 'exists'> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(
      `SELECT pg_advisory_xact_lock(hashtextextended($1, 0)),
              pg_advisory_xact_lock(hashtextextended($2, 0))`,
      [`ip:${reservation.ownerIpHash}`, `session:${reservation.sessionId}`],
    )

    const existing = await client.query<{ ownerIpHash: string }>(
      `SELECT owner_ip_hash AS "ownerIpHash"
       FROM injection_pod_reservations
       WHERE session_id = $1`,
      [reservation.sessionId],
    )
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK')
      return 'exists'
    }

    const count = await client.query<{ sessionCount: number }>(
      `SELECT COUNT(*)::int AS "sessionCount"
       FROM injection_pod_reservations
       WHERE owner_ip_hash = $1`,
      [reservation.ownerIpHash],
    )
    if ((count.rows[0]?.sessionCount ?? 0) >= limit) {
      await client.query('ROLLBACK')
      return 'limit'
    }

    await client.query(
      `INSERT INTO injection_pod_reservations
         (session_id, owner_ip_hash, pod_name, status)
       VALUES ($1, $2, $3, $4)`,
      [reservation.sessionId, reservation.ownerIpHash, reservation.podName ?? null, reservation.status ?? 'starting'],
    )
    await client.query('COMMIT')
    return 'reserved'
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}


export async function updatePodReservation(
  reservation: PodReservation,
): Promise<PodReservation | void> {
  console.log("updatePodReservation:", reservation)

  const { rows } = await pool.query<PodReservation>(
    `UPDATE injection_pod_reservations
       SET status = $1,
           created_at = $2,
           updated_at = $3,
           pod_name = $4
     WHERE owner_ip_hash = $5 AND session_id = $6

     RETURNING
       session_id AS "sessionId",
       owner_ip_hash AS "ownerIpHash",
       pod_name AS "podName",
       status,
       created_at AS "createdAt",
       updated_at AS "updatedAt"`,
    [
      reservation.status,
      reservation.createdAt,
      reservation.updatedAt,
      reservation.podName,
      reservation.ownerIpHash,
      reservation.sessionId,
    ],
  )

  if (!rows[0]) {
    const sess_id = reservation.sessionId
    console.warn(`Warning: failed to update session ${sess_id}`)
    return
  }
  return rows[0]
}

export async function preservePodReservation(sessionId: string, ownerIpHash: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE injection_pod_reservations
       SET status = 'preserved',
           preserved_until = NOW() + INTERVAL '30 minutes',
           updated_at = NOW()
     WHERE session_id = $1
       AND owner_ip_hash = $2
       AND status IN ('active', 'preserved')`,
    [sessionId, ownerIpHash],
  )
  return (rowCount ?? 0) > 0
}

export async function isPodReservationPreserved(sessionId: string, ownerIpHash: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `SELECT 1 FROM injection_pod_reservations
     WHERE session_id = $1 AND owner_ip_hash = $2 AND status = 'preserved'`,
    [sessionId, ownerIpHash],
  )
  return (rowCount ?? 0) > 0
}

export async function getPreservedPodReservationIds(): Promise<string[]> {
  const { rows } = await pool.query<{ sessionId: string }>(
    `SELECT session_id AS "sessionId"
     FROM injection_pod_reservations
     WHERE status = 'preserved' AND preserved_until > NOW()`,
  )
  return rows.map((row) => row.sessionId)
}

export async function claimPreservedPodReservationForCleanup(sessionId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE injection_pod_reservations
     SET status = 'deleting', preserved_until = NOW() + INTERVAL '1 minute', updated_at = NOW()
     WHERE session_id = $1 AND status = 'preserved'`,
    [sessionId],
  )
  return (rowCount ?? 0) > 0
}

export async function claimExpiredPreservedPodReservations(): Promise<Array<{ sessionId: string }>> {
  const { rows } = await pool.query<{ sessionId: string }>(
    `WITH expired AS (
       SELECT session_id
       FROM injection_pod_reservations
       WHERE status IN ('preserved', 'deleting')
         AND preserved_until IS NOT NULL
         AND preserved_until <= NOW()
       FOR UPDATE SKIP LOCKED
     )
     UPDATE injection_pod_reservations AS reservations
     SET status = 'deleting', updated_at = NOW()
     FROM expired
     WHERE reservations.session_id = expired.session_id
     RETURNING reservations.session_id AS "sessionId"`,
  )
  return rows
}

export async function deletePodReservation(
  reservation: NewPodReservation,
): Promise<void> {
  console.log("deletePodReservation", reservation)
  await pool.query<PodReservation>(
    `DELETE FROM  injection_pod_reservations
     WHERE session_id = $1`,
    [
      reservation.sessionId,
    ],
  )
}

export async function getCreatedAt(
  reservation: NewPodReservation,
): Promise<PodReservation> {
  console.log("getCreatedAt Reservation:", reservation)
  const { rows } = await pool.query<PodReservation>(
    `SELECT created_at AS "createdAt"
     FROM injection_pod_reservations
     WHERE session_id = $1 AND owner_ip_hash = $2

    `,
    [
      reservation.sessionId,
      reservation.ownerIpHash
    ],
  )

  if (!rows[0]) throw new Error('getCreatedAt returned no row.')
  return rows[0]
}


export async function getNumSessionsByIP(
  reservation: NewPodReservation,
): Promise<number> {
  const { rows } = await pool.query<{ session_count: number }>(
    `SELECT 
       COUNT(session_id) AS "session_count"
     FROM injection_pod_reservations
     WHERE owner_ip_hash = $1
    `,
    [
      reservation.ownerIpHash
    ],
  )

  if (!rows[0]) throw new Error('getNumSessionsByIP returned no row.')
  return rows[0].session_count
}

export async function deleteAllPodReservations(): Promise<void> {
  await pool.query<PodReservation>(
    `DELETE FROM  injection_pod_reservations`
  )
}

async function getActivePods(): Promise<string[]> {
  const namespace = getKubernetesNamespace()
  const coreAPI = getKubernetesApi()
  
  const response = await coreAPI.listNamespacedPod( {
      namespace: namespace
  })
  return (response.items || [])
    .filter((pod) => pod.status?.phase !== 'Failed' && pod.status?.phase !== 'Succeeded')
    .map((pod) => pod.metadata?.name)
    .filter((name): name is string => typeof name === 'string')
}


export async function cleanUpPodReservations(): Promise<void> {
  const activePods = new Set(await getActivePods())

  const { rows } = await pool.query<{ podName: string, sessionId:string  }>(
    `SELECT 
       pod_name as podName,
       session_id as sessionId
     FROM injection_pod_reservations
     WHERE status != 'starting'
    `
  )
  for (const pod of rows) {
    if (!pod.podName || !activePods.has(pod.podName)) {
        await deletePodReservation({
          sessionId: pod.sessionId,
          ownerIpHash: ''
        })
        console.info(`Removed stale pod reservation for ${pod.sessionId}`)
    }
  }
}




