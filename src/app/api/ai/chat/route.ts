import { NextRequest, NextResponse } from "next/server";
import { ChatTurnMessage, runMeridianAiChat } from "@/lib/ai/providers";
import { LiveWorkspaceSnapshot } from "@/lib/ai/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Multi-step tool loops against Groq can exceed the 10s Vercel Hobby default.
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      messages?: ChatTurnMessage[];
      workspaceContext?: string;
      liveState?: LiveWorkspaceSnapshot;
      userRole?: "MANAGER" | "MEMBER";
    };

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json(
        { error: "messages array is required." },
        { status: 400 }
      );
    }
    if (!body.liveState) {
      return NextResponse.json(
        { error: "liveState snapshot is required for live grounding." },
        { status: 400 }
      );
    }

    // Last 10 turns only: every tool-loop step resends the whole thread, and
    // Groq's free tier meters tokens per minute.
    const sanitizedMessages: ChatTurnMessage[] = body.messages
      .slice(-10)
      .map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || "").slice(0, 4000),
      }));

    const result = await runMeridianAiChat({
      messages: sanitizedMessages,
      workspaceContext: String(body.workspaceContext || "HOME"),
      liveState: body.liveState,
      userRole: body.userRole === "MEMBER" ? "MEMBER" : "MANAGER",
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[/api/ai/chat] Error:", err);
    return NextResponse.json(
      {
        error: "Unable to process Meridian AI request.",
        detail: err instanceof Error ? err.message.slice(0, 220) : undefined,
      },
      { status: 500 }
    );
  }
}
