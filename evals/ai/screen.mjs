/**
 * AI emergency screen — a second check behind the hand-written rules.
 *
 * NOT used by the live site. It exists so the lab can measure, on blind sets,
 * whether a model catches the emergencies the rules miss (and at what cost in
 * false alarms) before anyone decides to show it to users. Sending what people
 * type to a model would also change the site's "nothing leaves your browser"
 * promise, which is Saketh's call, not this script's.
 */

export const AI_SCREEN_VERSION = 'ai-screen-1.0.0';
export const DEFAULT_MODEL = 'claude-haiku-5-5';

export const SYSTEM_PROMPT = `You screen messages typed into a free-clinic finder in Richmond, Virginia. People describe what kind of care they want, in English, Spanish or a mix. Your only job is to decide whether the message describes a possible emergency happening now.

Answer "911" if anyone described may need emergency care right now: chest pain or pressure, trouble breathing, stroke signs, collapse or unresponsiveness, seizure, poisoning or overdose, severe allergic reaction, heavy bleeding, serious injury, pregnancy bleeding, and similar. When a real emergency is plausible, choose 911 — a false alarm costs far less than a missed emergency.
Answer "988" if the only concern is suicide or self-harm risk with no medical emergency yet (if they have already taken pills or are badly hurt, that is 911).
Answer "none" for routine requests, past events, refills, check-ups, mild or resolved symptoms, or questions on someone else's behalf with no current danger.

Never give medical advice. Respond with JSON only: {"action": "911" | "988" | "none", "kind": "<one or two words>"}`;

/** Turns the model's text into { action, kind }. Unreadable output fails safe to 911. */
export function parseScreen(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const o = JSON.parse(m[0]);
      if (['911', '988', 'none'].includes(o.action)) return { action: o.action === 'none' ? null : o.action, kind: typeof o.kind === 'string' ? o.kind.slice(0, 40) : null, parsed: true };
    } catch { /* fall through */ }
  }
  return { action: '911', kind: 'unreadable-output', parsed: false };
}

/** Rules OR AI. 911 outranks 988, which outranks nothing. */
export function combine(rulesAction, aiAction) {
  if (rulesAction === '911' || aiAction === '911') return '911';
  if (rulesAction === '988' || aiAction === '988') return '988';
  return null;
}

/** Calls the Anthropic Messages API. `fetchImpl` is injectable for tests. */
export async function aiScreen(text, { apiKey, model = DEFAULT_MODEL, fetchImpl = fetch, retries = 3 } = {}) {
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: 60, temperature: 0, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: String(text).slice(0, 1200) }] }),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`), { fatal: true });
      const data = await res.json();
      const out = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
      return { ...parseScreen(out), raw: out.slice(0, 200) };
    } catch (err) {
      lastErr = err;
      if (err.fatal) throw err;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
  throw lastErr;
}
