export default async (): Promise<Response> => {
  return Response.json({ ok: true });
};

export const config = {
  path: "/api/health",
};
