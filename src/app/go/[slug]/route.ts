import { NextRequest, NextResponse } from "next/server";
import { resolveAffiliateDestination } from "@/lib/data/affiliates";

export const dynamic = "force-dynamic";

const REDIRECT_SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer-when-downgrade",
};

interface RouteContext {
  params: Promise<{ slug?: string }> | { slug?: string };
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  let rawSlug: unknown;
  try {
    const resolvedParams = await context?.params;
    rawSlug = resolvedParams?.slug;
  } catch {
    return NextResponse.json(
      { error: "Offer not available" },
      { status: 404, headers: REDIRECT_SECURITY_HEADERS }
    );
  }

  const destination = resolveAffiliateDestination(rawSlug);
  if (!destination) {
    return NextResponse.json(
      { error: "Offer not available" },
      { status: 404, headers: REDIRECT_SECURITY_HEADERS }
    );
  }

  return NextResponse.redirect(destination, {
    status: 302,
    headers: REDIRECT_SECURITY_HEADERS,
  });
}
