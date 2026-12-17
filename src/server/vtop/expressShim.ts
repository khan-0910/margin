// Minimal stand-in for the parts of Express that the ported UniCC routes use,
// so the scraping code stays close to upstream and runs inside Next.js route handlers.
export type Request = { body: any; query: Record<string, string> };
export interface Response {
    status(code: number): Response;
    json(body: unknown): Response;
    sendStatus(code: number): Response;
}
type Handler = (req: Request, res: Response) => unknown | Promise<unknown>;
export interface Router {
    post(path: string, h: Handler): void;
    get(path: string, h: Handler): void;
    handlers: Record<string, Handler>;
}

function Router(): Router {
    const handlers: Record<string, Handler> = {};
    return {
        handlers,
        post: (p, h) => { handlers[`POST ${p}`] = h; },
        get: (p, h) => { handlers[`GET ${p}`] = h; },
    };
}

export async function runRoute(router: Router, req: globalThis.Request): Promise<globalThis.Response> {
    const handler = router.handlers[`${req.method} /`];
    if (!handler) return globalThis.Response.json({ error: "Not found" }, { status: 404 });

    let body: any = {};
    try { body = await req.json(); } catch { /* empty or invalid body */ }

    let status = 200;
    let payload: unknown = null;
    const res: Response = {
        status(code) { status = code; return res; },
        json(b) { payload = b; return res; },
        sendStatus(code) { status = code; payload = null; return res; },
    };

    try {
        await handler({ body, query: {} }, res);
    } catch (err: any) {
        status = 500;
        payload = { success: false, error: err?.message || "Server error" };
    }
    return globalThis.Response.json(payload, { status, headers: { "Cache-Control": "no-store" } });
}

const express = { Router };
export default express;
