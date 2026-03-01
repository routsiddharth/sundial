import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const email = data.user.email || "";

      // Check columbia.edu domain
      if (!email.endsWith("@columbia.edu")) {
        await supabase.auth.signOut();
        return NextResponse.redirect(
          `${origin}/?error=invalid_domain`
        );
      }

      // Upsert user profile on first sign-in
      await supabase.from("users").upsert(
        {
          id: data.user.id,
          email,
          name:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.name ||
            email.split("@")[0],
          avatar_url: data.user.user_metadata?.avatar_url || null,
        },
        { onConflict: "id" }
      );

      return NextResponse.redirect(`${origin}/dashboard`);
    }
  }

  return NextResponse.redirect(`${origin}/?error=auth_failed`);
}
