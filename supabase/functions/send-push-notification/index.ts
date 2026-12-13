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
      error: authError,
    } = await callerClient.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload = (await req.json()) as PushRequestBody;
    let recipientUserId: string | null = null;
    let title = "DakarCare Notification";
    let body = "You have a new update in DakarCare.";

    if (payload.mode === "test") {
      recipientUserId = user.id;
      title = "DakarCare Remote Push";
      body = "Remote push notifications via Supabase Edge Function are active.";
    } else if (payload.mode === "appointment" && typeof payload.appointmentId === "string") {
      const { data: appt } = await adminClient
        .from("appointments")
        .select("id, patient_id, doctor_id, doctor_name, patient_name, slot, mode, status")
        .eq("id", payload.appointmentId)
        .maybeSingle();

      // Return uniform 403 for missing or unauthorized appointments (no ID oracle)
      if (!appt) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (appt.patient_id === user.id) {
        const { data: docProfile } = await adminClient
          .from("profiles")
          .select("id")
          .eq("role", "doctor")
          .eq("doctor_id", appt.doctor_id)
          .maybeSingle();
        recipientUserId = docProfile?.id ?? null;
        title = appt.status === "cancelled"
          ? "Appointment Cancelled"
          : "New Appointment Request";
        body = appt.status === "cancelled"
          ? `${appt.patient_name} cancelled the ${appt.slot} consultation.`
          : `${appt.patient_name} requested a ${appt.mode} visit for ${appt.slot}.`;
      } else {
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
        const statusLabel = appt.status.charAt(0).toUpperCase() + appt.status.slice(1);
        title = `Appointment ${statusLabel}`;
        body = `${appt.doctor_name} updated your ${appt.slot} visit to ${appt.status}.`;
      }
    } else {
      return new Response(JSON.stringify({ error: "Invalid push request" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!recipientUserId) {
      return new Response(
        JSON.stringify({ delivered: false, reason: "No recipient account registered." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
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
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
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
        title,
        body,
        sound: "default",
        channelId: "default",
        data: payload.appointmentId ? { appointmentId: payload.appointmentId } : {},
      }),
    });

    return new Response(
      JSON.stringify({ delivered: expoRes.ok }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: "Unable to dispatch notification." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
