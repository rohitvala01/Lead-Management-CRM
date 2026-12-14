import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import {
  getUserNotificationsPayload,
  subscribeToUserNotifications,
} from "@/lib/notify";
import { ensureFollowUpScheduler } from "@/lib/followUpScheduler";

export const dynamic = "force-dynamic";

export async function GET(request) {
  ensureFollowUpScheduler();
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const encoder = new TextEncoder();
  let cleanup = null;

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let lastSerialized = "";
      let unsubscribe = null;
      let reminderTimer = null;
      let heartbeatTimer = null;

      const closeStream = () => {
        if (closed) return;
        closed = true;
        if (unsubscribe) unsubscribe();
        if (reminderTimer) clearInterval(reminderTimer);
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      cleanup = closeStream;

      const sendEvent = (event, data) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closeStream();
        }
      };

      const pushIfChanged = async (force = false) => {
        if (closed) return;
        try {
          const payload = await getUserNotificationsPayload(authUser);
          const serialized = JSON.stringify(payload);
          if (force || serialized !== lastSerialized) {
            lastSerialized = serialized;
            sendEvent("notifications", payload);
          }
        } catch (error) {
          console.error("SSE notifications push error:", error);
        }
      };

      request.signal.addEventListener("abort", closeStream);

      // Send initial state immediately
      await pushIfChanged(true);

      // Push immediately when notifications are created or marked read
      unsubscribe = subscribeToUserNotifications(authUser.id, () => {
        pushIfChanged(true);
      });

      // Periodically check time-based follow-up reminders (only pushes if changed)
      reminderTimer = setInterval(() => {
        pushIfChanged(false);
      }, 30000);

      // Keep-alive heartbeat comment
      heartbeatTimer = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          closeStream();
        }
      }, 25000);
    },
    cancel() {
      if (cleanup) cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
