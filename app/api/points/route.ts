import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Giriş yapılmamış." },
      { status: 401 }
    );
  }

  const { points } = await request.json();

  if (typeof points !== "number" || points <= 0) {
    return NextResponse.json(
      { error: "Geçersiz puan." },
      { status: 400 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("points")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return NextResponse.json(
      { error: "Profil bulunamadı." },
      { status: 404 }
    );
  }

  const newPoints = profile.points + points;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ points: newPoints })
    .eq("id", user.id);

  if (updateError) {
    return NextResponse.json(
      { error: updateError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    points: newPoints,
  });
}
