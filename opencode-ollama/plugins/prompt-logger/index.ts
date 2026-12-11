
import { Plugin } from "@opencode/plugin";
import { appendFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { gunzipSync } from "node:zlib";

const LOG_PATH = "/var/log/opencode/prompts.jsonl";

function replaceNullCharacters(value: unknown): unknown {
    if (typeof value === "string") return value.replace(/\u0000/g, "\\u0000");
    if (Array.isArray(value)) return value.map(replaceNullCharacters);
    if (typeof value === "object" && value !== null) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [
            key.replace(/\u0000/g, "\\u0000"),
            replaceNullCharacters(item),
        ]));
    }
    return value;
}

async function readRequestBody(request: Request): Promise<unknown> {
    const headers = request.headers;
    const bytes = Buffer.from(await request.clone().arrayBuffer());
    const isGzip = headers.get("content-encoding")?.toLowerCase().includes("gzip")
        || (bytes[0] === 0x1f && bytes[1] === 0x8b);

    let decoded = bytes;
    if (isGzip) {
        try {
            decoded = gunzipSync(bytes);
        } catch {
            return {
                unavailable: "gzip body could not be decoded",
                contentType: headers.get("content-type"),
                contentEncoding: headers.get("content-encoding"),
                byteLength: bytes.length,
            };
        }
    }

    const rawBody = decoded.toString("utf8");
    try {
        return replaceNullCharacters(JSON.parse(rawBody));
    } catch {
        if (rawBody.includes("\u0000")) {
            return {
                unavailable: "binary request body was not logged",
                contentType: headers.get("content-type"),
                contentEncoding: headers.get("content-encoding"),
                byteLength: decoded.length,
            };
        }
        return replaceNullCharacters(rawBody);
    }
}

export default Plugin.define({
    id: "prompt-logger",

    async setup(ctx) {

        await ctx.session.hook("http.request", async (event) => {

            if (event.kind !== "primary") return;

            
                const body = await readRequestBody(event.request);

                const record = {
                    requestId: randomUUID(),
                    sessionId: event.sessionID,
                    timestamp: new Date().toISOString(),
                    kind: event.kind,
                    body
                };

                await appendFile(
                    LOG_PATH,
                    JSON.stringify(record) + "\n",
                    { encoding: "utf8", mode: 0o600 }
                );

            
        });
    }
});



// export default Plugin.define({
//     id: "prompt-logger",

//     async setup(ctx) {
//         await ctx.session.hook("http.request", async (event) => {
//             if (event.kind !== "primary") return;

//             const rawBody = await event.request.clone().text();
//             const body = JSON.parse(rawBody);

//             const record = {
//                 requestId: randomUUID(),
//                 sessionId: event.sessionID,
//                 timestamp: new Date().toISOString(),
//                 kind: event.kind,
//                 body
//             };

//             const serialized = JSON.stringify(record) + "\n";

//             console.log("Serialized length:", serialized.length);
//         });
//     }
// });
