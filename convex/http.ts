import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { createArithmeticAgent } from "./langgraphWorkflow";

const http = httpRouter();

http.route({
  path: "/chat",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    // Cannot invoke the function
    //X [ERROR] Could not resolve "node:async_hooks"
    const workflow = createArithmeticAgent();

    return new Response("Testing langgraph streaming");
  }),
});

export default http;
