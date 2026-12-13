import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const AVATAR_PALETTE = ["#0B7A88", "#0284C7", "#7C3AED", "#DB2777", "#059669", "#D97706"];

const DEFAULT_SLOTS = [
  "Today 14:30",
  "Today 16:00",
  "Tomorrow 09:00",
  "Tomorrow 11:00",
  "Tomorrow 14:30",
  "Tomorrow 16:30",
];

interface CreateDoctorPayload {
  name: string;
  specialty: string;
  clinic: string;
  neighborhood: string;
  feeXof: number;
  bio: string;
  email: string;
  password: string;
  availableSlots?: string[];
  avatarColor?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const {
      data: { user },
      error: authErr,
    } = await callerClient.auth.getUser();

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: callerProfile } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (callerProfile?.role !== "admin") {
      return new Response(JSON.stringify({ error: "Admin access required." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as CreateDoctorPayload;
    const name = body.name?.trim().slice(0, 120) ?? "";
    const specialty = body.specialty?.trim().slice(0, 80) ?? "";
    const clinic = body.clinic?.trim().slice(0, 120) ?? "";
    const neighborhood = body.neighborhood?.trim().slice(0, 120) ?? "";
    const bio = body.bio?.trim().slice(0, 600) ?? "";
    const email = body.email?.trim().toLowerCase().slice(0, 160) ?? "";
    const password = body.password ?? "";
    const feeXof = Number(body.feeXof);

    if (!name || !specialty || !clinic || !neighborhood || !email || !password) {
      return new Response(
        JSON.stringify({ error: "All doctor profile and login credential fields are required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!EMAIL_RE.test(email)) {
      return new Response(
        JSON.stringify({ error: "Please enter a valid email address." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (password.length < 8 || password.length > 128) {
      return new Response(
        JSON.stringify({ error: "Password must be between 8 and 128 characters." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!Number.isFinite(feeXof) || feeXof <= 0 || feeXof > 1000000) {
      return new Response(
        JSON.stringify({ error: "Consultation fee must be between 1 and 1,000,000 XOF." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const slots =
      Array.isArray(body.availableSlots) && body.availableSlots.length > 0
        ? body.availableSlots.slice(0, 12).map((s) => s.trim().slice(0, 40)).filter(Boolean)
        : DEFAULT_SLOTS;

    const avatarColor =
      typeof body.avatarColor === "string" && HEX_COLOR_RE.test(body.avatarColor)
        ? body.avatarColor
        : AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

    const { data: createdAuth, error: createAuthErr } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role: "doctor" },
        user_metadata: { full_name: name },
      });

    if (createAuthErr || !createdAuth.user) {
      return new Response(
        JSON.stringify({ error: "Could not create doctor login account (email may already exist)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: doctor, error: docErr } = await adminClient
      .from("doctors")
      .insert({
        name,
        specialty,
        clinic,
        neighborhood,
        fee_xof: Math.round(feeXof),
        bio: bio || `${specialty} specialist at ${clinic}.`,
        avatar_color: avatarColor,
        available_slots: slots,
      })
      .select("*")
      .single();

    if (docErr || !doctor) {
      await adminClient.auth.admin.deleteUser(createdAuth.user.id).catch(() => {});
      return new Response(
        JSON.stringify({ error: "Could not create doctor record." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { error: profErr } = await adminClient.from("profiles").insert({
      id: createdAuth.user.id,
      full_name: name,
      email,
      role: "doctor",
      doctor_id: doctor.id,
      neighborhood,
    });

    if (profErr) {
      await adminClient.from("doctors").delete().eq("id", doctor.id);
      await adminClient.auth.admin.deleteUser(createdAuth.user.id).catch(() => {});
      return new Response(
        JSON.stringify({ error: "Could not link doctor profile." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ doctor, credentials: { email } }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: "Unable to create doctor account." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
