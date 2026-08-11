import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const UA = "FinVerse contact.jainilm@gmail.com";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }
  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/sec-api/, "").replace(/^\/?/, "/");
    // efts.sec.gov hosts the EDGAR full-text search API; everything else goes to www.sec.gov
    const isEfts = path.startsWith("/LATEST/search-index") || path.startsWith("/LATEST/search");
    const host = isEfts ? "https://efts.sec.gov" : "https://www.sec.gov";
    const target = `${host}${path === "/" ? "" : path}${url.search}`;
    const res = await fetch(target, {
      headers: {
        "User-Agent": UA,
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
      },
    });
    const ct = res.headers.get("content-type") || "application/json";
    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: { ...corsHeaders, "Content-Type": ct },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "SEC proxy failed" }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
