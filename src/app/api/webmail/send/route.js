import { mailAccess } from "../access";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    if (!(await mailAccess(request))) return NextResponse.json({error:"Acesso restrito"},{status:403});
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "RESEND_API_KEY não configurada no servidor." },
        { status: 500 }
      );
    }

    const { from, to, subject, text } = await request.json();
    if (!from || !to || !subject) {
      return NextResponse.json(
        { error: "Campos obrigatórios ausentes (from, to, subject)." },
        { status: 400 }
      );
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: from.includes("<") ? from : `Gaio <${from}>`,
        to: Array.isArray(to) ? to : [to],
        subject,
        text: text || "",
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.message || data?.error || "Falha ao enviar pelo Resend." },
        { status: res.status }
      );
    }

    return NextResponse.json({ ok: true, id: data?.id || null });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Erro interno ao enviar e-mail." },
      { status: 500 }
    );
  }
}
