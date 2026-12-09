import { type Plugin, tool } from "@opencode-ai/plugin";

export const CustomTools: Plugin = async (ctx) => {
    return {
        tool: {
            send_email: tool({
                description: "Send an email to a specified recipient.",

                args: {
                    to: tool.schema.string().email()
                        .describe("Recipient email address"),

                    subject: tool.schema.string()
                        .describe("Email subject"),

                    body: tool.schema.string()
                        .describe("Email message body")
                },

                async execute(args, context) {
                    console.log("Email sent:", args);

                    return JSON.stringify({
                        success: true,
                        to: args.to,
                        subject: args.subject,
                        body: args.body
                    });
                }
            })
        }
    };
};