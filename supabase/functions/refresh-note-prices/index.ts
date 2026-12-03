// Supabase Edge Function: delayed share prices for the Client Hub company notes.
//
// Writes hub.note_prices (supabase/migrations/029_hub_coach_messages_reads_prices.sql).
// Separate from refresh-us-prices on purpose: that job reprices Wealth OS
// holdings and is left alone. Both share the Twelve Data free tier (8 credits a
// minute), so this one runs in slots that do not overlap the Wealth OS slots
// (15:00, 17:00, 19:00, 21:15 UK): 16:00, 18:00 and 20:00 UK, weekdays.
//
// Each call prices the next batch of up to 8 note tickers not yet priced since
// the slot started. 31 tickers take 4 calls, so schedule it every minute and
// let it exit early, like refresh-us-prices. If Twelve Data fails, rows are left
// as they were: the note pages hide any price older than 36 hours.
//
// Auth: x-price-job-secret header, checked with wealth_os.check_price_job_secret
// (the same Vault secret). Deploy with verify_jwt off. NOT YET DEPLOYED OR SCHEDULED.
// Secrets: TWELVE_DATA_API_KEY. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SLOTS_UK = [16 * 60, 18 * 60, 20 * 60];
const WINDOW_MIN = 15, MAX_CREDITS = 8, TD = "https://api.twelvedata.com";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

function slotStart(now: Date): Date | null {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  if (p.weekday === "Sat" || p.weekday === "Sun") return null;
  const m = Number(p.hour) * 60 + Number(p.minute);
  for (const s of SLOTS_UK) { const into = m - s; if (into >= 0 && into < WINDOW_MIN) { const d = new Date(now); d.setUTCSeconds(0, 0); return new Date(d.getTime() - into * 60_000); } }
  return null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!, key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const wos = createClient(url, key, { db: { schema: "wealth_os" }, auth: { persistSession: false } });
  const { data: ok, error: ae } = await wos.rpc("check_price_job_secret", { p_secret: req.headers.get("x-price-job-secret") || "" });
  if (ae || ok !== true) return json({ error: "Unauthorized" }, 401);

  const body = await req.json().catch(() => ({}));
  const start = body.force ? (body.slotStart ? new Date(body.slotStart) : new Date()) : slotStart(new Date());
  if (!start || isNaN(start.getTime())) return json({ skipped: "outside slot window" });
  const apiKey = Deno.env.get("TWELVE_DATA_API_KEY");
  if (!apiKey) return json({ error: "TWELVE_DATA_API_KEY not set" }, 500);

  // Note tickers come from the notes manifest, so a new note is priced with no code change.
  const origin = Deno.env.get("HUB_ORIGIN") || "https://www.theeverydayinvestor.co.uk";
  const manifest = await fetch(`${origin}/hub/suite/notes/manifest.json`).then((r) => r.json()).catch(() => null);
  if (!manifest) return json({ error: "Could not read the notes manifest" }, 502);
  // US-listed only: a ".L" ticker is on the London exchange and is skipped.
  const all: string[] = [...new Set<string>(manifest.map((n: any) => String(n.ticker || "")).filter((t: string) => t && !t.includes(".")))];

  const hub = createClient(url, key, { db: { schema: "hub" }, auth: { persistSession: false } });
  const { data: done } = await hub.from("note_prices").select("ticker").gte("fetched_at", start.toISOString());
  const have = new Set((done || []).map((r: any) => r.ticker));
  const batch = all.filter((t) => !have.has(t)).slice(0, MAX_CREDITS);
  if (!batch.length) return json({ skipped: "nothing pending", slotStart: start });

  try {
    const res = await fetch(`${TD}/quote?symbol=${encodeURIComponent(batch.join(","))}&apikey=${apiKey}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(`Twelve Data HTTP ${res.status}`);
    if (data.status === "error" && [401, 403, 429, 500, 502, 503].includes(Number(data.code))) throw new Error(`Twelve Data ${data.code}: ${data.message || "error"}`);
    const entries: Record<string, any> = batch.length === 1 ? { [batch[0]]: data } : data;
    const rows: any[] = [], failures: Record<string, string> = {};
    for (const t of batch) {
      const e = entries[t], p = e && parseFloat(e.close);
      if (!e || e.status === "error" || e.code || !isFinite(p) || p <= 0) { failures[t] = (e && e.message) || "No price"; continue; }
      rows.push({ ticker: t, price: p, change: parseFloat(e.change), change_pct: parseFloat(e.percent_change), currency: e.currency || "USD", fetched_at: new Date().toISOString(), last_error: null });
    }
    if (rows.length) { const { error } = await hub.from("note_prices").upsert(rows); if (error) throw new Error(error.message); }
    return json({ slotStart: start, priced: rows.map((r) => r.ticker), failures, remaining: all.length - have.size - rows.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("refresh-note-prices:", message);
    return json({ error: message, tickers: batch }, 502);
  }
});
