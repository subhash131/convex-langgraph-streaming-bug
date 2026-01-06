"use node";
import { v } from "convex/values";
import { action } from "./_generated/server";
import { createArithmeticAgent } from "./langgraphWorkflow";
import { api } from "./_generated/api";
import { Id } from "./_generated/dataModel";

export const invoke = action({
  args: {
    prompt: v.string(),
  },
  handler: async (ctx, args) => {
    const workflow = createArithmeticAgent();
    const messages = (await ctx.runQuery(api.message.getAllMessages)).map(
      (msg) => msg.message,
    );
    let messageId: Id<"messages"> | null = null;

    const stream = await workflow.stream({
      messages: [...messages, args.prompt],
    });

    // Forced to insert each chunks to mimic the streaming, which is not optimal
    for await (const chunk of stream) {
      if (!chunk.llmCall?.messages?.length) continue;
      if (!messageId) {
        messageId = await ctx.runMutation(api.message.insertMessage, {
          message: chunk.llmCall?.messages.at(-1)?.content,
        });
      } else {
        await ctx.runMutation(api.message.updateMessage, {
          message: chunk.llmCall?.messages.at(-1)?.content,
          messageId,
        });
      }
    }
  },
});
