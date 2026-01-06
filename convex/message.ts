import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getAllMessages = query({
  args: {},
  handler: async (ctx, args) => {
    const res = await ctx.db.query("messages").collect();

    return res;
  },
});

export const insertMessage = mutation({
  args: {
    message: v.string(),
  },
  handler: async (ctx, { message }) => {
    const res = await ctx.db.insert("messages", {
      message,
    });

    return res;
  },
});
export const updateMessage = mutation({
  args: {
    message: v.string(),
    messageId: v.id("messages"),
  },
  handler: async (ctx, { message, messageId }) => {
    const res = await ctx.db.patch(messageId, {
      message,
    });

    return res;
  },
});
