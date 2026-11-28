import { NextResponse } from "next/server";
import { createClient, isAllowedEmail } from "@/lib/supabase/server";
import { getNinjaDevices, ninjaConfigured, type NinjaDevice } from "@/lib/ninja";

export const dynamic = "force-dynamic";

const CACHE_MS = 2 * 60_000;
let cache: { at: number; devices: NinjaDevice[] } | null = null;

// GET /api/ninja[?refresh=1] -> { configured, devices: [{ name, online, lastContact }] }
// When the NinjaOne credentials aren't set, answers configured:false (not an error) so the page can say so.
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAllowedEmail(user.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!ninjaConfigured()) return NextResponse.json({ configured: false, devices: [] });

  const refresh = new URL(request.url).searchParams.get("refresh") === "1";
  if (!refresh && cache && Date.now() - cache.at < CACHE_MS) {
    return NextResponse.json({ configured: true, devices: cache.devices });
  }

  try {
    const devices = await getNinjaDevices();
    cache = { at: Date.now(), devices };
    return NextResponse.json({ configured: true, devices });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { configured: true, devices: [], error: err instanceof Error ? err.message : "Failed to load NinjaOne devices" },
      { status: 502 }
    );
  }
}
