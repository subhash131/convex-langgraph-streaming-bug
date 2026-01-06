"use node";
import { tool } from "@langchain/core/tools";
import * as z from "zod";
import { ChatAnthropic } from "@langchain/anthropic";
import { StateGraph, START, END } from "@langchain/langgraph";
import { Annotation, MessagesAnnotation } from "@langchain/langgraph";
import {
  AIMessage,
  ToolMessage,
  SystemMessage,
} from "@langchain/core/messages";

export const add = tool(({ a, b }) => a + b, {
  name: "add",
  description: "Add two numbers",
  schema: z.object({
    a: z.number(),
    b: z.number(),
  }),
});

export const multiply = tool(({ a, b }) => a * b, {
  name: "multiply",
  description: "Multiply two numbers",
  schema: z.object({
    a: z.number(),
    b: z.number(),
  }),
});

export const divide = tool(({ a, b }) => a / b, {
  name: "divide",
  description: "Divide two numbers",
  schema: z.object({
    a: z.number(),
    b: z.number(),
  }),
});

export const toolsByName = {
  add,
  multiply,
  divide,
};
export type ToolName = keyof typeof toolsByName;

export const tools = Object.values(toolsByName);

export const MessagesState = Annotation.Root({
  ...MessagesAnnotation.spec,
  llmCalls: Annotation<number>({
    reducer: (x, y) => x + y,
    default: () => 0,
  }),
});

export type MessagesStateType = typeof MessagesState.State;

export function createLlmNode(modelWithTools: any) {
  return async function llmCall(state: MessagesStateType) {
    return {
      messages: [
        await modelWithTools.invoke([
          new SystemMessage(
            "You are a helpful assistant tasked with performing arithmetic on a set of inputs.",
          ),
          ...state.messages,
        ]),
      ],
      llmCalls: 1,
    };
  };
}

export async function toolNode(state: MessagesStateType) {
  const lastMessage = state.messages.at(-1);

  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    return { messages: [] };
  }

  const results: ToolMessage[] = [];

  for (const toolCall of lastMessage.tool_calls ?? []) {
    if (!(toolCall.name in toolsByName)) {
      throw new Error(`Unknown tool: ${toolCall.name}`);
    }

    const tool = toolsByName[toolCall.name as ToolName];
    const observation = await tool.invoke(toolCall);
    results.push(observation);
  }

  return { messages: results };
}

export async function shouldContinue(state: MessagesStateType) {
  const lastMessage = state.messages.at(-1);

  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    return END;
  }

  return lastMessage.tool_calls?.length ? "toolNode" : END;
}

export function createArithmeticAgent({
  modelName = "claude-sonnet-4-5-20250929",
  temperature = 0,
} = {}) {
  const model = new ChatAnthropic({ model: modelName, temperature });
  const modelWithTools = model.bindTools(tools);

  const agent = new StateGraph(MessagesState)
    .addNode("llmCall", createLlmNode(modelWithTools))
    .addNode("toolNode", toolNode)
    .addEdge(START, "llmCall")
    .addConditionalEdges("llmCall", shouldContinue, ["toolNode", END])
    .addEdge("toolNode", "llmCall")
    .compile();

  return agent;
}
