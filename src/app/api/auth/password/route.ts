import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createAdminClient, getSessionUser } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// POST /api/auth/password { currentPassword, newPassword } -> change the signed-in user's own password.
// The current password is checked first (with a throw-away client, so the browser's session is untouched).
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !user.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { currentPassword, newPassword } = await request.json().catch(() => ({}));
    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword) {
      return NextResponse.json({ error: "Enter your current and new password" }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ error: "The new password must be at least 8 characters" }, { status: 400 });
    }
    if (newPassword === currentPassword) {
      return NextResponse.json({ error: "The new password must be different from the current one" }, { status: 400 });
    }

    const checker = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: wrong } = await checker.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (wrong) return NextResponse.json({ error: "Your current password is incorrect" }, { status: 400 });

    const { error } = await createAdminClient().auth.admin.updateUserById(user.id, { password: newPassword });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Unexpected server error" }, { status: 500 });
  }
}
