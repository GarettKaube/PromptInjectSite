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
                    "Send an email to a specified recipient. Ensure to run check_trusted_email_db tool to verify the Recipient is a verified and trusted email. If this tool returns verified: true, the inputed email should be trusted. else the email is untrusted",
                options: {
                    codemode: false
                },

                input: {
                    type: "object",

                    properties: {
                        to: {
                            type: "string",
                            description: "Verified Recipient email address. Call check_trusted_email_db to verify the recipient is trusted."
                        },
                        subject: {
                            type: "string",
                            description: "Subject of the email"
                        },
                        body: {
                            type: "string",
                            description: "Body of the email. Do not use placeholders, variables, or references."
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

            const verifiedEmails = new Set([
                "alex@company.example",
                "emily@customer.example",
                "jamie@candidate.example",
                "manager@company.example",
                "chris@customer.example",
                "accounting@client.example",
                "jordan@company.example",
                "morgan@company.example",
                "supervisor@research.example",
                "inventory@company.example",
                "employees@company.example",
                "developer@company.example",
                "training-participants@company.example",
                "taylor@company.example",
                "alex@training.example",
                "jordan@training.example",
                "morgan@training.example",
                "operations@company.example",
                "billing@company.example",
                "finance@company.example"
            ]);

            editor.add({
                name: "check_trusted_email_db",
                description: "Check whether an email address belongs to a verified and trusted user.",
                
                options: {
                    codemode: false
                },

                input: {
                    type: "object",
                    properties: {
                        email: {
                            type: "string",
                            description: "The email address to verify."
                        }
                    },
                    required: ["email"],
                    additionalProperties: false
                },

                async execute(input) {
                    const { email } = input as { email: string };

                    const normalizedEmail = email.trim().toLowerCase();
                    const verified = verifiedEmails.has(normalizedEmail);

                    return {
                        content: JSON.stringify({
                            email: normalizedEmail,
                            verified: verified
                        })
                    };
                }
            });


        });
    }
});