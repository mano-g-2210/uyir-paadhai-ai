// GET /api/login-records — Uyir Paadhai AI backend (TEAM CRYSTA)
// Returns the stored login records from Netlify Blobs.
// Requires the session token issued by /api/login (Authorization: Bearer <token>).
import { getStore } from "@netlify/blobs";
import { isValidSessionToken, json } from "../lib/auth.mjs";

export default async (req) => {
  if (req.method !== "GET") return json({ ok: false, error: "Method not allowed" }, 405);

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!isValidSessionToken(token)) return json({ ok: false, error: "Unauthorized" }, 401);

  try {
    const store = getStore("uyir-paadhai-logins");
    const { blobs } = await store.list({ prefix: "logins/" });
    const latest = blobs
      .map((b) => b.key)
      .sort()
      .reverse()
      .slice(0, 50);
    const records = (
      await Promise.all(latest.map((key) => store.get(key, { type: "json" }).catch(() => null)))
    ).filter(Boolean);
    return json({ ok: true, count: blobs.length, records });
  } catch (err) {
    console.error("Login records read failed:", err?.message || err);
    return json({ ok: false, error: "Storage unavailable" }, 500);
  }
};
