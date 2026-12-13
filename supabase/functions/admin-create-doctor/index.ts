import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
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
    const name = body.name?.trim() ?? "";
    const specialty = body.specialty?.trim() ?? "";
    const clinic = body.clinic?.trim() ?? "";
    const neighborhood = body.neighborhood?.trim() ?? "";
    const bio = body.bio?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const feeXof = Number(body.feeXof);

    if (!name || !specialty || !clinic || !neighborhood || !email || !password) {
      return new Response(
        JSON.stringify({ error: "All doctor profile and login credential fields are required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (password.length < 6) {
      return new Response(
        JSON.stringify({ error: "Password must be at least 6 characters." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!Number.isFinite(feeXof) || feeXof <= 0) {
      return new Response(
        JSON.stringify({ error: "Consultation fee must be a positive number." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const slots =
      Array.isArray(body.availableSlots) && body.availableSlots.length > 0
        ? body.availableSlots.map((s) => s.trim()).filter(Boolean)
        : DEFAULT_SLOTS;

    const avatarColor =
      body.avatarColor ??
      AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

    // 1. Create Supabase Auth account for the doctor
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
        JSON.stringify({
          error: createAuthErr?.message ?? "Could not create doctor login account.",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Insert doctor directory record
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
      await adminClient.auth.admin.deleteUser(createdAuth.user.id);
      return new Response(
        JSON.stringify({ error: docErr?.message ?? "Could not create doctor record." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Link profile row with role='doctor' and doctor_id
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
      await adminClient.auth.admin.deleteUser(createdAuth.user.id);
      return new Response(
        JSON.stringify({ error: profErr.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        doctor,
        credentials: { email },
      }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Unexpected error",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
