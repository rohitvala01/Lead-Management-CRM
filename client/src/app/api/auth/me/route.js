import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthUser } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("crm_token")?.value;
    if (!token) {
      return NextResponse.json({ user: null, setupRequired: false });
    }

    const user = await getAuthUser();
    return NextResponse.json({
      user,
      setupRequired: false,
    });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json(
      { user: null, error: "Failed to check authentication" },
      { status: 500 }
    );
  }
}
