import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/middleware";
// Refresh only. Every protected server page and mutation independently verifies access.
export async function proxy(request: NextRequest) {
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-")))
    return NextResponse.next();
  try {
    const { response } = await refreshSession(request);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return NextResponse.next();
  }
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:webp|png|jpg|svg|woff2)$).*)",
  ],
};
