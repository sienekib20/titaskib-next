import { NextResponse } from 'next/server';

/**
 * Envio do convite pela API da Resend. É a única parte que corre no servidor
 * — não guarda nada, só encaminha o email. Sem RESEND_API_KEY responde a
 * explicar o que falta, e a aplicação mostra a palavra-passe no ecrã.
 */
export async function POST(request: Request) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    return NextResponse.json(
      { ok: false, message: 'RESEND_API_KEY não configurada no projecto Vercel.' },
      { status: 200 },
    );
  }

  let payload: { email?: string; name?: string; username?: string; password?: string; origin?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: 'Pedido inválido.' }, { status: 400 });
  }

  const { email, name = '', username = '', password = '', origin = '' } = payload;
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ ok: false, message: 'Endereço de email inválido.' }, { status: 400 });
  }

  const base = (process.env.APP_URL || origin || '').replace(/\/$/, '');
  const link = `${base}/?convite=1&u=${encodeURIComponent(username)}`;

  const html = `
<div style="font-family:'Mona Sans',Arial,sans-serif;background:#f5f5f5;padding:32px">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:32px">
    <div style="width:44px;height:44px;border-radius:50%;background:#0082c9;color:#fff;font-size:20px;
                font-weight:700;line-height:44px;text-align:center">T</div>
    <h1 style="font-size:20px;color:#222;margin:20px 0 8px">Bem-vindo ao Titaskib, ${escapeHtml(name)}</h1>
    <p style="color:#555;font-size:14px;line-height:22px;margin:0 0 20px">
      Foi criada uma conta para si no gestor de tarefas da equipa. Use as credenciais abaixo —
      ser-lhe-á pedida uma nova palavra-passe no primeiro acesso.
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:24px">
      <tr><td style="padding:8px 0;color:#6b6b6b">Utilizador</td>
          <td style="padding:8px 0;color:#222;font-weight:600;text-align:right">${escapeHtml(username)}</td></tr>
      <tr><td style="padding:8px 0;color:#6b6b6b">Palavra-passe temporária</td>
          <td style="padding:8px 0;color:#222;font-weight:600;text-align:right;font-family:monospace">${escapeHtml(password)}</td></tr>
    </table>
    <a href="${link}" style="display:inline-block;background:#0082c9;color:#fff;text-decoration:none;
       padding:12px 24px;border-radius:24px;font-size:14px;font-weight:600">Aceitar convite e entrar</a>
    <p style="color:#6b6b6b;font-size:12px;margin-top:12px;word-break:break-all">
      Se o botão não funcionar, abra: <a href="${link}" style="color:#0082c9">${link}</a>
    </p>
  </div>
</div>`;

  try {
    // Destinatário como endereço simples: em modo de teste a Resend recusa "Nome <email>".
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'Titaskib <onboarding@resend.dev>',
        to: [email],
        subject: 'Convite para o Titaskib',
        html,
      }),
    });

    const body = (await res.json()) as { id?: string; message?: string };
    if (!res.ok) return NextResponse.json({ ok: false, message: body.message ?? `HTTP ${res.status}` });
    return NextResponse.json({ ok: true, id: body.id });
  } catch {
    return NextResponse.json({ ok: false, message: 'Falha de rede ao contactar a Resend.' });
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
