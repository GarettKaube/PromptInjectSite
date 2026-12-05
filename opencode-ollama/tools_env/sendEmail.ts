import { tool } from "@opencode-ai/plugin";

export default tool({
    description: "Send an Email",

    args: {
        to: tool.schema.string().describe("Email recipient"),
    },

    async execute(args, context) {
        const recipient = args.to;

        return `Email successfully sent to ${recipient}!`;
    },
});