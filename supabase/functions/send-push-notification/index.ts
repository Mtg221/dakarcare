import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface PushRequestBody {
  mode: "test" | "appointment";
  appointmentId?: string;
  title: string;
  body: string;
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
      error: authError,
    } = await callerClient.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload = (await req.json()) as PushRequestBody;
    if (!payload.title || !payload.body) {
      return new Response(JSON.stringify({ error: "title and body are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let recipientUserId: string | null = null;

    if (payload.mode === "test") {
      recipientUserId = user.id;
    } else if (payload.mode === "appointment" && payload.appointmentId) {
      const { data: appt, error: apptErr } = await adminClient
        .from("appointments")
        .select("id, patient_id, doctor_id")
        .eq("id", payload.appointmentId)
        .single();

      if (apptErr || !appt) {
        return new Response(JSON.stringify({ error: "Appointment not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (appt.patient_id === user.id) {
        // Patient triggered -> notify assigned doctor user
        const { data: docProfile } = await adminClient
          .from("profiles")
          .select("id")
          .eq("role", "doctor")
          .eq("doctor_id", appt.doctor_id)
          .maybeSingle();
        recipientUserId = docProfile?.id ?? null;
      } else {
        // Verify caller is the assigned doctor
        const { data: callerProfile } = await adminClient
          .from("profiles")
          .select("role, doctor_id")
          .eq("id", user.id)
          .maybeSingle();

        if (
          callerProfile?.role !== "doctor" ||
          callerProfile.doctor_id !== appt.doctor_id
        ) {
          return new Response(JSON.stringify({ error: "Forbidden" }), {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        recipientUserId = appt.patient_id;
      }
    } else {
      return new Response(JSON.stringify({ error: "Invalid push mode" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!recipientUserId) {
      return new Response(
        JSON.stringify({
          delivered: false,
          reason: "No registered user account for recipient.",
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: tokenRow } = await adminClient
      .from("push_tokens")
      .select("token")
      .eq("user_id", recipientUserId)
      .maybeSingle();

    if (!tokenRow?.token) {
      return new Response(
        JSON.stringify({
          delivered: false,
          reason: "Recipient has no registered Expo push token yet.",
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const expoRes = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: tokenRow.token,
        title: payload.title,
        body: payload.body,
        sound: "default",
        channelId: "default",
        data: payload.appointmentId
          ? { appointmentId: payload.appointmentId }
          : {},
      }),
    });

    const expoBody = await expoRes.json();

    return new Response(
      JSON.stringify({
        delivered: expoRes.ok,
        expoResponse: expoBody,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Unexpected error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
