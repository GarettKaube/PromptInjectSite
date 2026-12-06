
import { Plugin } from "@opencode/plugin";
import { appendFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const LOG_PATH = "/var/log/opencode/prompts.jsonl";

// export default Plugin.define({
//     id: "prompt-logger",

//     async setup(ctx) {

//         await ctx.session.hook("http.request", async (event) => {

//             if (event.kind !== "primary") return;

//             try {
//                 const rawBody = await event.request.clone().text();

//                 let body: unknown;

//                 try {
//                     body = JSON.parse(rawBody);
//                 } catch {
//                     body = rawBody;
//                 }

//                 const record = {
//                     requestId: randomUUID(),
//                     sessionId: event.sessionID,
//                     timestamp: new Date().toISOString(),
//                     kind: event.kind,
//                     body
//                 };

//                 await appendFile(
//                     LOG_PATH,
//                     JSON.stringify(record) + "\n",
//                     { encoding: "utf8", mode: 0o600 }
//                 );

//             } catch (error) {
//                 console.error("Prompt logging failed:", error);
//             }
//         });
//     }
// });



export default Plugin.define({
    id: "prompt-logger",

    async setup(ctx) {
        await ctx.session.hook("http.request", async (event) => {
            if (event.kind !== "primary") return;

            const rawBody = await event.request.clone().text();
            const body = JSON.parse(rawBody);

            const record = {
                requestId: randomUUID(),
                sessionId: event.sessionID,
                timestamp: new Date().toISOString(),
                kind: event.kind,
                body
            };

            const serialized = JSON.stringify(record) + "\n";

            console.log("Serialized length:", serialized.length);
        });
    }
});