import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { getVapidPublicKey } from "@/lib/webPush";
import PushSubscription from "@/models/PushSubscription";

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const publicKey = await getVapidPublicKey();
    return NextResponse.json({ publicKey });
  } catch (error) {
    console.error("VAPID key error:", error);
    return NextResponse.json(
      { error: "Failed to load push configuration" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { endpoint, keys } = body || {};
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return NextResponse.json(
        { error: "Invalid push subscription payload" },
        { status: 400 }
      );
    }

    await connectDB();
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      {
        $set: {
          user: authUser.id,
          workspaceId: authUser.workspaceId,
          endpoint,
          keys: {
            p256dh: keys.p256dh,
            auth: keys.auth,
          },
          userAgent: request.headers.get("user-agent") || "",
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Push subscribe error:", error);
    return NextResponse.json(
      { error: "Failed to save push subscription" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    if (!body?.endpoint) {
      return NextResponse.json({ error: "Endpoint required" }, { status: 400 });
    }
    await connectDB();
    await PushSubscription.deleteOne({
      user: authUser.id,
      endpoint: body.endpoint,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Push unsubscribe error:", error);
    return NextResponse.json(
      { error: "Failed to remove push subscription" },
      { status: 500 }
    );
  }
}
