import { Pool } from 'pg'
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

export type ReservationStatus = 'starting' | 'active' | 'deleting'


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
  const items = response.items

  const active_pods: string[] = []

  for (const item in items) {
    active_pods.push(item)
  }
  return active_pods
}


export async function cleanUpPodReservations(): Promise<void> {
  const active_pods = await getActivePods()

  const { rows } = await pool.query<{ podName: string, sessionId:string  }>(
    `SELECT 
       pod_name as podName,
       session_id as sessionId
     FROM injection_pod_reservations
     WHERE status != 'starting'
    `
  )
  for (const pod of rows) {
    if (active_pods.includes(pod.podName)) {
        await deletePodReservation({
          sessionId: pod.sessionId,
          ownerIpHash: ''
        })
    }
  }
}
