import { createClient } from "npm:@supabase/supabase-js@2.110.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  Deno.env.get("SUPABASE_SECRET_KEY") ??
  "";
const resendApiKey = Deno.env.get("RESEND_API_KEY") ?? "";
const resetFrom = Deno.env.get("PASSKEY_RESET_FROM") ??
  "Budgtr <onboarding@resend.dev>";
const codePepper = Deno.env.get("PASSKEY_RESET_CODE_PEPPER") ?? "";

const admin = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  serviceKey || "placeholder-service-key",
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6}$/;
const PASSKEY_PATTERN = /^\d{4}$/;
const CODE_TTL_MS = 10 * 60 * 1000;
const REQUEST_COOLDOWN_MS = 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 5;
const MAX_CODE_ATTEMPTS = 5;
const MAX_REQUESTS_PER_IP_HOUR = 10;

type ResetRow = {
  id: string;
  user_id: number;
  code_hash: string;
  expires_at: string;
  attempts: number;
  created_at: string;
};

type UserRow = {
  id: number;
  username: string;
  email: string;
  status: string | null;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const normalizeEmail = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

const toHex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

const sha256Hex = async (value: string) =>
  toHex(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );

const hmacHex = async (value: string, secret: string) => {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  return toHex(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)),
  );
};

const randomHex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

const generateCode = () => {
  const max = 1_000_000;
  const limit = Math.floor(0x100000000 / max) * max;
  const values = new Uint32Array(1);
  let value = 0;

  do {
    crypto.getRandomValues(values);
    value = values[0];
  } while (value >= limit);

  return String(value % max).padStart(6, "0");
};

const requestIpHash = (request: Request) => {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    "";

  if (!ip) return null;
  return sha256Hex(`${ip}:${codePepper}`);
};

const getActiveUserByEmail = async (email: string) => {
  const { data, error } = await admin
    .from("bgtr_users")
    .select("id, username, email, status")
    .ilike("email", escapeLike(email))
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<UserRow>();

  if (error) {
    console.error("Passkey reset user lookup failed", error);
    return null;
  }

  if (!data || data.status === "inactive") {
    return null;
  }

  return data;
};

const sendResetEmail = async (to: string, code: string) => {
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0F3D3E;">
      <h2 style="margin: 0 0 12px;">Reset your Budgtr passkey</h2>
      <p style="margin: 0 0 16px;">Your reset code is:</p>
      <p style="font-size: 32px; font-weight: 700; letter-spacing: 8px; margin: 0 0 16px;">${code}</p>
      <p style="margin: 0 0 8px;">This code expires in 10 minutes.</p>
      <p style="margin: 0; color: #666;">If you did not request this, you can ignore this email.</p>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resetFrom,
      to: [to],
      subject: "Your Budgtr passkey reset code",
      html,
      text:
        `Your Budgtr passkey reset code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    }),
  });

  if (!response.ok) {
    console.error("Passkey reset email failed", {
      status: response.status,
      body: await response.text(),
    });
    return false;
  }

  return true;
};

const sendChangedEmail = async (to: string) => {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resetFrom,
      to: [to],
      subject: "Your Budgtr passkey was changed",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0F3D3E;">
          <h2 style="margin: 0 0 12px;">Passkey changed</h2>
          <p style="margin: 0 0 8px;">Your Budgtr passkey was reset successfully.</p>
          <p style="margin: 0; color: #666;">If you did not make this change, contact support immediately.</p>
        </div>
      `,
      text:
        "Your Budgtr passkey was reset successfully. If you did not make this change, contact support immediately.",
    }),
  });

  if (!response.ok) {
    console.error("Passkey changed email failed", {
      status: response.status,
      body: await response.text(),
    });
  }
};

const handleRequest = async (request: Request) => {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);

  if (!EMAIL_PATTERN.test(email)) {
    return json({ ok: false, error: "Enter a valid email address." });
  }

  const user = await getActiveUserByEmail(email);
  const genericResponse = json({ ok: true });

  if (!user) {
    return genericResponse;
  }

  const now = Date.now();
  const hourAgo = new Date(now - 60 * 60 * 1000).toISOString();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();

  const { data: recent, error: recentError } = await admin
    .from("bgtr_passkey_resets")
    .select("created_at")
    .eq("user_id", user.id)
    .gte("created_at", hourAgo)
    .order("created_at", { ascending: false });

  if (recentError) {
    console.error("Passkey reset rate limit lookup failed", recentError);
    return genericResponse;
  }

  const lastRequestAt = recent?.[0]?.created_at
    ? new Date(recent[0].created_at).getTime()
    : 0;

  if (
    (recent?.length ?? 0) >= MAX_REQUESTS_PER_HOUR ||
    (lastRequestAt > 0 && now - lastRequestAt < REQUEST_COOLDOWN_MS)
  ) {
    return genericResponse;
  }

  const ipHash = await requestIpHash(request);

  if (ipHash) {
    const { count } = await admin
      .from("bgtr_passkey_resets")
      .select("id", { count: "exact", head: true })
      .eq("requested_ip_hash", ipHash)
      .gte("created_at", hourAgo);

    if ((count ?? 0) >= MAX_REQUESTS_PER_IP_HOUR) {
      return genericResponse;
    }
  }

  await admin
    .from("bgtr_passkey_resets")
    .delete()
    .eq("user_id", user.id)
    .lt("created_at", dayAgo);

  await admin
    .from("bgtr_passkey_resets")
    .update({ used_at: new Date(now).toISOString() })
    .eq("user_id", user.id)
    .is("used_at", null);

  const code = generateCode();
  const codeHash = await hmacHex(`${user.id}:${code}`, codePepper);
  const expiresAt = new Date(now + CODE_TTL_MS).toISOString();

  const { data: reset, error: insertError } = await admin
    .from("bgtr_passkey_resets")
    .insert({
      user_id: user.id,
      code_hash: codeHash,
      expires_at: expiresAt,
      requested_ip_hash: ipHash,
    })
    .select("id")
    .single();

  if (insertError || !reset) {
    console.error("Passkey reset insert failed", insertError);
    return genericResponse;
  }

  const sent = await sendResetEmail(user.email, code);

  if (!sent) {
    await admin.from("bgtr_passkey_resets").delete().eq("id", reset.id);
  }

  return genericResponse;
};

const handleConfirm = async (request: Request) => {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  const newPasskey = typeof body?.newPasskey === "string"
    ? body.newPasskey.trim()
    : "";

  if (!EMAIL_PATTERN.test(email)) {
    return json({ ok: false, error: "Enter a valid email address." });
  }

  if (!CODE_PATTERN.test(code)) {
    return json({ ok: false, error: "Enter the 6-digit code." });
  }

  if (!PASSKEY_PATTERN.test(newPasskey)) {
    return json({ ok: false, error: "Enter a 4-digit passkey." });
  }

  const user = await getActiveUserByEmail(email);

  if (!user) {
    return json({ ok: false, error: "Invalid or expired code." });
  }

  const { data: reset, error: resetError } = await admin
    .from("bgtr_passkey_resets")
    .select("id, user_id, code_hash, expires_at, attempts, created_at")
    .eq("user_id", user.id)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<ResetRow>();

  if (resetError || !reset || reset.attempts >= MAX_CODE_ATTEMPTS) {
    return json({ ok: false, error: "Invalid or expired code." });
  }

  const expectedHash = await hmacHex(`${user.id}:${code}`, codePepper);

  if (expectedHash !== reset.code_hash) {
    const nextAttempts = reset.attempts + 1;
    await admin
      .from("bgtr_passkey_resets")
      .update({
        attempts: nextAttempts,
        used_at: nextAttempts >= MAX_CODE_ATTEMPTS
          ? new Date().toISOString()
          : null,
      })
      .eq("id", reset.id)
      .eq("attempts", reset.attempts);

    return json({ ok: false, error: "Invalid or expired code." });
  }

  const salt = randomHex(16);
  const passkey = await sha256Hex(`${newPasskey}:${salt}`);

  const { data: updatedUser, error: updateError } = await admin
    .from("bgtr_users")
    .update({ passkey, salt })
    .eq("id", user.id)
    .select("id, username, email")
    .single();

  if (updateError || !updatedUser) {
    console.error("Passkey reset update failed", updateError);
    return json(
      { ok: false, error: "Could not reset your passkey. Try again." },
      500,
    );
  }

  const usedAt = new Date().toISOString();

  await admin
    .from("bgtr_passkey_resets")
    .update({ used_at: usedAt })
    .eq("id", reset.id);

  await admin
    .from("bgtr_passkey_resets")
    .update({ used_at: usedAt })
    .eq("user_id", user.id)
    .is("used_at", null);

  await sendChangedEmail(updatedUser.email);

  return json({
    ok: true,
    user: {
      id: updatedUser.id,
      username: updatedUser.username,
      email: updatedUser.email,
    },
  });
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return json({ ok: false, error: "Method not allowed." }, 405);
  }

  if (!supabaseUrl || !serviceKey || !resendApiKey || !codePepper) {
    console.error("Passkey reset function is missing required secrets");
    return json({ ok: false, error: "Recovery is unavailable." }, 500);
  }

  const body = await request.clone().json().catch(() => null);
  const action = body?.action;

  if (action === "request") {
    return handleRequest(request);
  }

  if (action === "confirm") {
    return handleConfirm(request);
  }

  return json({ ok: false, error: "Unknown action." }, 400);
});
