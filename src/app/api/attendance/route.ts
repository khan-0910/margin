import router from "@/server/vtop/routes/attendance";
import { runRoute } from "@/server/vtop/expressShim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Run close to VTOP (Mumbai) and allow time for captcha retries.
export const preferredRegion = "bom1";
export const maxDuration = 60;

export async function POST(req: Request) {
    return runRoute(router, req);
}
