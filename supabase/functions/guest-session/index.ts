import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const COOKIE_NAME = 'nova_guest_token';
const MAX_AGE_SEC = 12 * 60 * 60; // 12 hours

const corsHeaders = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
});

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(byteLen: number): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get('cookie') || '';
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const headers = corsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get('action') || 'init';

    if (action === 'cleanup') {
      const { data } = await supabase.rpc('cleanup_expired_guest_sessions', { p_inactivity_minutes: 30 });
      return new Response(JSON.stringify({ deleted: data ?? 0 }), {
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'end') {
      const cookieToken = readCookie(req, COOKIE_NAME);
      if (cookieToken) {
        const tokenHash = await sha256Hex(cookieToken);
        await supabase.rpc('end_guest_session', { p_token_hash: tokenHash });
      }
      return new Response(JSON.stringify({ ended: true }), {
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          'Set-Cookie': `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0`,
        },
      });
    }

    if (action === 'heartbeat') {
      const cookieToken = readCookie(req, COOKIE_NAME);
      if (!cookieToken) {
        return new Response(JSON.stringify({ active: false }), {
          status: 401,
          headers: { ...headers, 'Content-Type': 'application/json' },
        });
      }
      const tokenHash = await sha256Hex(cookieToken);
      const { data } = await supabase.rpc('heartbeat_guest_session', {
        p_token_hash: tokenHash,
        p_inactivity_minutes: 30,
      });
      const row = Array.isArray(data) ? data[0] : data;
      return new Response(JSON.stringify({ active: !!row, session: row || null }), {
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'score' && req.method === 'POST') {
      const cookieToken = readCookie(req, COOKIE_NAME);
      if (!cookieToken) {
        return new Response(JSON.stringify({ ok: false, reason: 'No active guest session' }), {
          status: 401,
          headers: { ...headers, 'Content-Type': 'application/json' },
        });
      }
      const body = await req.json();
      const tokenHash = await sha256Hex(cookieToken);
      const { data, error } = await supabase.rpc('submit_guest_score', {
        p_token_hash: tokenHash,
        p_game_id: String(body.gameId || ''),
        p_score: Math.floor(Number(body.score || 0)),
        p_duration_sec: Math.max(0, Math.floor(Number(body.durationSec || 0))),
      });
      if (error || !data) {
        return new Response(JSON.stringify({ ok: false, reason: 'Score rejected or session expired' }), {
          status: 400,
          headers: { ...headers, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    // Default: init / resume session using HttpOnly cookie
    let token = readCookie(req, COOKIE_NAME);
    if (token) {
      const tokenHash = await sha256Hex(token);
      const { data } = await supabase.rpc('heartbeat_guest_session', {
        p_token_hash: tokenHash,
        p_inactivity_minutes: 30,
      });
      const existing = Array.isArray(data) ? data[0] : data;
      if (existing) {
        return new Response(JSON.stringify({ session: existing }), {
          headers: { ...headers, 'Content-Type': 'application/json' },
        });
      }
    }

    // Create fresh cryptographically random guest session
    token = randomHex(32);
    const tokenHash = await sha256Hex(token);
    const displayId = `NOVA-PLAYER-${randomHex(2).toUpperCase()}`;

    const { data, error } = await supabase.rpc('create_guest_session', {
      p_token_hash: tokenHash,
      p_public_display_id: displayId,
      p_ttl_hours: 12,
    });
    if (error) throw error;
    const session = Array.isArray(data) ? data[0] : data;

    return new Response(JSON.stringify({ session }), {
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=${MAX_AGE_SEC}`,
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
});
