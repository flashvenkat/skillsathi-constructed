import { NextResponse } from "next/server";
import { getSarvamConfigStatus } from "@/lib/sarvam/config";
import {
  isAuthorizedDemoRequest,
  isKillSwitchActive,
} from "@/lib/sarvam/demo-auth";
import {
  DocAiJobIdSchema,
  fetchDocAiCompletedMarkdown,
} from "@/lib/sarvam/doc-ai-lifecycle";

export async function GET(request: Request) {
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  const url = new URL(request.url);
  const jobId = url.searchParams.get("jobId") ?? "";

  const parsed = DocAiJobIdSchema.safeParse(jobId);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Provide a valid Document AI jobId query parameter." },
      { status: 400 }
    );
  }

  if (killSwitch) {
    return NextResponse.json(
      { ok: false, error: "Emergency kill switch is active." },
      { status: 503 }
    );
  }

  if (!authorized || !liveReady) {
    return NextResponse.json(
      {
        ok: false,
        mode: "demo",
        isLive: false,
        authorized,
        error: "Live Document AI job polling requires protected demo authorization.",
      },
      { status: 403 }
    );
  }

  const result = await fetchDocAiCompletedMarkdown(parsed.data, {
    signal: request.signal,
    liveEnabledOverride: true,
    maxPolls: 3,
  });

  return NextResponse.json(
    { ...result, authorized },
    { status: result.ok ? 200 : 502 }
  );
}
