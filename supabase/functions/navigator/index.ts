// RVA Health Connect care navigator — Supabase Edge Function.
// POST { message: string, history?: [{role, content}] }
// → { reply, urgent, resources: [card...], mode: 'ai' | 'basic' }
//
// The Anthropic API key lives only in this function's secrets (ANTHROPIC_API_KEY), never in
// the browser. Without a key the function still works, using the rule-based matcher in core.js.
// Nothing the user types is logged or stored.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  cardFor, cleanRequest, contextForModel, detectUrgency, fallbackReply,
  parseModelOutput, SYSTEM_PROMPT, urgentReply,
} from "./core.js";

const ALLOWED_ORIGINS = [
  "https://coolbrosaketh-bit.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
];
const MODEL = Deno.env.get("NAVIGATOR_MODEL") ?? "claude-haiku-5-5";

function cors(origin: string | null) {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Vary": "Origin",
  };
}

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
  auth: { persistSession: false },
});

// Listings change rarely; cache them in the warm worker for 5 minutes.
let cache: { at: number; resources: any[]; locations: any[] } | null = null;
async function loadDirectory() {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache;
  const [{ data: resources, error: e1 }, { data: locations, error: e2 }] = await Promise.all([
    supabase.from("resources").select("*"),
    supabase.from("locations").select("*"),
  ]);
  if (e1 || e2) throw new Error("directory unavailable");
  cache = { at: Date.now(), resources: resources ?? [], locations: locations ?? [] };
  return cache;
}

async function askModel(message: string, history: any[], resources: any[]) {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return null;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 500,
      system: `${SYSTEM_PROMPT}\n\nLISTINGS:\n${JSON.stringify(contextForModel(resources))}`,
      messages: [...history, { role: "user", content: message }],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const text = (data.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
  return parseModelOutput(text, resources);
}

Deno.serve(async (req) => {
  const headers = { ...cors(req.headers.get("origin")), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Use POST." }), { status: 405, headers });

  let input;
  try {
    input = cleanRequest(await req.json());
  } catch (e) {
    const msg = e instanceof SyntaxError ? "Invalid request." : (e as Error).message;
    return new Response(JSON.stringify({ error: msg }), { status: 400, headers });
  }

  try {
    const { resources, locations } = await loadDirectory();
    const byId = new Map(resources.map((r) => [r.id, r]));
    const respond = (out: { reply: string; resourceIds: string[]; urgent?: string }, mode: string) =>
      new Response(JSON.stringify({
        reply: out.reply,
        urgent: out.urgent ?? null,
        mode,
        resources: out.resourceIds.map((id) => byId.get(id)).filter(Boolean).map((r) => cardFor(r, locations)),
      }), { headers });

    // 1. Safety first, with no model involved.
    const urgency = detectUrgency(input.message);
    if (urgency) return respond(urgentReply(urgency, resources), "safety");

    // 2. AI navigator when a key is configured; rule-based matcher otherwise or on any failure.
    let out = null;
    try { out = await askModel(input.message, input.history, resources); } catch { out = null; }
    if (out) return respond(out, "ai");
    return respond(fallbackReply(resources, input.message), "basic");
  } catch {
    return new Response(JSON.stringify({
      error: "The navigator is having trouble right now. You can still search the directory, or call 211 for help finding services.",
    }), { status: 503, headers });
  }
});
