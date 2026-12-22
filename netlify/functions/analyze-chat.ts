import { handleAnalyzeChat } from "../../src/server/geminiHandlers.ts";

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const result = await handleAnalyzeChat(body);
  return Response.json(result.body, { status: result.status });
};

export const config = {
  path: "/api/analyze-chat",
};
