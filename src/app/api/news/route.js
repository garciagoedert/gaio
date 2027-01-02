export const dynamic = "force-dynamic";

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const limit = Math.min(30, Math.max(1, Number(params.get("limit") || 12)));
  const category = (params.get("category") || "").trim();
  const url = new URL("https://trilhanews.com/api/feed");
  url.searchParams.set("limit", String(limit));
  if (category) url.searchParams.set("category", category);

  try {
    const res = await fetch(url.toString(), {
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return Response.json(
        { source: "Trilha News", items: [] },
        { status: 200, headers: { "Cache-Control": "no-store" } },
      );
    }
    const data = await res.json();
    return Response.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch {
    return Response.json(
      { source: "Trilha News", items: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }
}
