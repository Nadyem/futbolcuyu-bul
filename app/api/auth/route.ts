import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();

  const { nickname, password, action } = await request.json();

  if (!nickname || !password) {
    return NextResponse.json(
      { error: "Nickname ve parola gerekli." },
      { status: 400 }
    );
  }

  const email = `${nickname}@futbolcuyubul.local`;

  if (action === "register") {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    if (!data.user) {
      return NextResponse.json(
        { error: "Kullanıcı oluşturulamadı." },
        { status: 400 }
      );
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .insert({
        id: data.user.id,
        nickname,
      });

    if (profileError) {
      return NextResponse.json(
        { error: profileError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  }

  if (action === "login") {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return NextResponse.json(
        { error: "Nickname veya parola yanlış." },
        { status: 401 }
      );
    }

    return NextResponse.json({ success: true });
  }

  return NextResponse.json(
    { error: "Geçersiz işlem." },
    { status: 400 }
  );
}
