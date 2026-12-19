// Uyir Paadhai AI backend auth helpers — Created by TEAM CRYSTA
// Credentials are checked on the server only. The password itself is never
// stored in code: only its SHA-256 hash is kept as a fallback.
// Override in Netlify: Site settings -> Environment variables
//   ADMIN_USER_ID, ADMIN_PASSWORD_HASH (SHA-256 hex), SESSION_SECRET
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const FALLBACK_USER_ID = "admin";
const FALLBACK_PASSWORD_HASH =
  "7e77f7b1a0fae60588eb74dd38365408a8dd1f4010b2f4907efe1b34fa6038fa";

export const sha256 = (value) =>
  createHash("sha256").update(String(value)).digest("hex");

function env(name) {
  try {
    return Netlify.env.get(name) || process.env[name] || "";
  } catch {
    return process.env[name] || "";
  }
}

export function adminUserId() {
  return env("ADMIN_USER_ID") || FALLBACK_USER_ID;
}

function adminPasswordHash() {
  return (env("ADMIN_PASSWORD_HASH") || FALLBACK_PASSWORD_HASH).toLowerCase();
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function checkCredentials(userId, password) {
  return (
    safeEqual(String(userId || "").trim(), adminUserId()) &&
    safeEqual(sha256(password || ""), adminPasswordHash())
  );
}

export function makeSessionToken() {
  const secret = env("SESSION_SECRET") || adminPasswordHash();
  return createHmac("sha256", secret)
    .update(`uyir-paadhai:${adminUserId()}`)
    .digest("hex");
}

export function isValidSessionToken(token) {
  return !!token && safeEqual(token, makeSessionToken());
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
