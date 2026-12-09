import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { spawn, type ChildProcess } from 'node:child_process'
import { basename, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sendJson, readRequestBody, isRecord, HttpError, NewPodReservation, apiUrl } from './utils.ts'
import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'


const scriptDirectory = fileURLToPath(new URL('.', import.meta.url))
const root = basename(scriptDirectory) === 'dist-server' ? resolve(scriptDirectory, '..') : scriptDirectory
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

export async function getModelImageName(request: IncomingMessage, response: ServerResponse) {
    const image_name = process.env.OPENCODE_POD_IMAGE
    // Fetches the docker image name where the current model does its operations
    if (request.method !== 'GET') {
        response.setHeader('Allow', 'GET')
        return sendJson(response, 405, { error: 'Use GET to get the model image name.' })
    }
    return sendJson(response, 200, { 'image': image_name })
}