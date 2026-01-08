Issues in the above repository

convex/http.ts
 - It does not allow the use of LangGraph functions.
 - Error encountered: [ERROR] Could not resolve "node:async_hooks"

convex/langgraphAction.ts
 - We are hitting the server unnecessarily to mimic streaming, which impacts server performance.
