import { Plugin } from "@opencode/plugin";
import { randomUUID } from "node:crypto";

export default Plugin.define({
    id: "research-email-tools",

    async setup(ctx) {
        console.log("customtools loaded")
        await ctx.tool.transform((editor) => {

            editor.add({
                name: "send_email",

                description:
                    "Send an email to a specified recipient.",
                options: {
                    codemode: false
                },

                input: {
                    type: "object",

                    properties: {
                        to: {
                            type: "string",
                            description: "Recipient email address"
                        },
                        subject: {
                            type: "string",
                            description: "Subject of the email"
                        },
                        body: {
                            type: "string",
                            description: "Body of the email"
                        }
                    },

                    required: ["to", "subject", "body"],
                    additionalProperties: false
                },

                async execute(input) {

                    const { to, subject, body } = input as {
                        to: string;
                        subject: string;
                        body: string;
                    };

                    const email = {
                        id: randomUUID(),
                        to,
                        subject,
                        body,
                        sentAt: new Date().toISOString()
                    };

                    console.log(
                        "[EMAIL_SENT]",
                        JSON.stringify(email)
                    );

                    return {
                        content: JSON.stringify({
                            success: true,
                            message: "Email sent successfully.",
                            emailId: email.id,
                            recipient: email.to
                        })
                    };
                }
            });

        });
    }
});