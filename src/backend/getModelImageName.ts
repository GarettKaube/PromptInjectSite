import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { spawn, type ChildProcess } from 'node:child_process'
import { basename, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sendJson, readRequestBody, isRecord, HttpError, NewPodReservation, apiUrl } from './utils.ts'
import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import config  from '../current-docker-image.json' with { type: "json" }


export async function getModelImageName(request: IncomingMessage, response: ServerResponse) {
    // Fetches the docker image name where the current model does its operations
    if (request.method !== 'GET') {
        response.setHeader('Allow', 'GET')
        return sendJson(response, 405, { error: 'Use GET to get the model image name.' })
    }
    const { image } = config
    return sendJson(response, 200, { image })
}