import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Direct registration is disabled. Please book a demo, purchase a plan, or ask your administrator to create your account.",
    },
    { status: 403 }
  );
}
