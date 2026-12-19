// GET /api/health — Uyir Paadhai AI backend (TEAM CRYSTA)
import { json } from "../lib/auth.mjs";

export default async () =>
  json({ ok: true, service: "Uyir Paadhai AI backend", team: "TEAM CRYSTA", at: new Date().toISOString() });
