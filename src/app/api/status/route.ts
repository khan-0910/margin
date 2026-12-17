export const dynamic = "force-dynamic";

export function GET() {
    return Response.json({ text: "API is working" }, { headers: { "Cache-Control": "no-store" } });
}
