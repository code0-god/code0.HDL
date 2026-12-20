export const dynamic = "force-static";

export function GET() {
  return Response.json({ deployed: process.env.DEPLOYED_SHA?.trim() || null });
}
