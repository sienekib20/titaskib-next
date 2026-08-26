import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const runtime = 'nodejs';   // nodemailer precisa de TCP

/**
 * Envio do convite pela primeira via configurada:
 *
 *  1. Brevo (BREVO_API_KEY) — basta ter o remetente verificado na conta e
 *     entrega a qualquer destinatário, sem domínio próprio.
 *  2. SMTP (SMTP_HOST/PORT/USER/PASS) — Gmail, Zoho, servidor da empresa…
 *  3. Resend (RESEND_API_KEY) — sem domínio verificado só entrega ao titular.
 *
 * Nada é guardado no servidor: a rota só encaminha a mensagem.
 */
export async function POST(request: Request) {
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
  const html = inviteHtml({ name, username, password, link });
  const subject = 'Convite para o Titaskib';

  if (process.env.BREVO_API_KEY) {
    return sendByBrevo({ email, name, subject, html, link });
  }
  if (process.env.SMTP_HOST) {
    return sendBySmtp({ email, subject, html, link });
  }
  if (process.env.RESEND_API_KEY) {
    return sendByResend({ email, subject, html, link });
  }

  return NextResponse.json({
    ok: false,
    link,
    message: 'Envio de email não configurado. Defina BREVO_API_KEY (mais simples) '
      + 'ou SMTP_HOST/SMTP_USER/SMTP_PASS nas variáveis de ambiente.',
  });
}

/** Separa "Nome <email>" em nome e endereço. */
function splitFrom(from: string): { name: string; email: string } {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].replace(/^["']|["']$/g, ''), email: m[2] } : { name: '', email: from.trim() };
}

async function sendByBrevo(
  { email, name, subject, html, link }: { email: string; name: string; subject: string; html: string; link: string },
) {
  const from = splitFrom(process.env.MAIL_FROM || 'Titaskib <no-reply@localhost>');
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY as string,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: from.name || 'Titaskib', email: from.email },
        to: [name ? { email, name } : { email }],
        subject,
        htmlContent: html,
      }),
    });

    const body = (await res.json()) as { messageId?: string; message?: string };
    if (res.ok) return NextResponse.json({ ok: true, id: body.messageId, link, via: 'brevo' });
    return NextResponse.json({ ok: false, link, message: `Brevo: ${body.message ?? `HTTP ${res.status}`}` });
  } catch {
    return NextResponse.json({ ok: false, link, message: 'Falha de rede ao contactar a Brevo.' });
  }
}

async function sendBySmtp({ email, subject, html, link }: { email: string; subject: string; html: string; link: string }) {
  const port = Number(process.env.SMTP_PORT ?? 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,                       // 465 = TLS directo; 587 = STARTTLS
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? '' }
      : undefined,
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER || 'titaskib@localhost',
      to: email,
      subject,
      html,
    });
    return NextResponse.json({ ok: true, id: info.messageId, link, via: 'smtp' });
  } catch (erro) {
    const detalhe = erro instanceof Error ? erro.message : 'erro desconhecido';
    return NextResponse.json({ ok: false, link, message: `SMTP: ${detalhe}` });
  }
}

async function sendByResend({ email, subject, html, link }: { email: string; subject: string; html: string; link: string }) {
  try {
    // Destinatário como endereço simples: em modo de teste a Resend recusa "Nome <email>".
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'Titaskib <onboarding@resend.dev>',
        to: [email],
        subject,
        html,
      }),
    });

    const body = (await res.json()) as { id?: string; message?: string };
    if (res.ok) return NextResponse.json({ ok: true, id: body.id, link, via: 'resend' });

    // Traduz a limitação mais comum (conta sem domínio verificado).
    const bruto = body.message ?? `HTTP ${res.status}`;
    const sandbox = /only send testing emails/i.test(bruto);
    return NextResponse.json({
      ok: false,
      link,
      sandbox,
      message: sandbox
        ? 'A conta Resend ainda não tem domínio verificado, por isso só entrega no email do titular. '
          + 'Verifique um domínio em resend.com/domains — ou configure SMTP_HOST/SMTP_USER/SMTP_PASS '
          + 'para enviar já a partir de uma conta de email normal.'
        : bruto,
    });
  } catch {
    return NextResponse.json({ ok: false, link, message: 'Falha de rede ao contactar a Resend.' });
  }
}

function inviteHtml({ name, username, password, link }: { name: string; username: string; password: string; link: string }) {
  const e = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  return `
<div style="font-family:'Mona Sans',Arial,sans-serif;background:#f5f5f5;padding:32px">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:32px">
    <div style="width:44px;height:44px;border-radius:50%;background:#0082c9;color:#fff;font-size:20px;
                font-weight:700;line-height:44px;text-align:center">T</div>
    <h1 style="font-size:20px;color:#222;margin:20px 0 8px">Bem-vindo ao Titaskib, ${e(name)}</h1>
    <p style="color:#555;font-size:14px;line-height:22px;margin:0 0 20px">
      Foi criada uma conta para si no gestor de tarefas da equipa. Use as credenciais abaixo —
      ser-lhe-á pedida uma nova palavra-passe no primeiro acesso.
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:24px">
      <tr><td style="padding:8px 0;color:#6b6b6b">Utilizador</td>
          <td style="padding:8px 0;color:#222;font-weight:600;text-align:right">${e(username)}</td></tr>
      <tr><td style="padding:8px 0;color:#6b6b6b">Palavra-passe temporária</td>
          <td style="padding:8px 0;color:#222;font-weight:600;text-align:right;font-family:monospace">${e(password)}</td></tr>
    </table>
    <a href="${e(link)}" style="display:inline-block;background:#0082c9;color:#fff;text-decoration:none;
       padding:12px 24px;border-radius:24px;font-size:14px;font-weight:600">Aceitar convite e entrar</a>
    <p style="color:#6b6b6b;font-size:12px;margin-top:12px;word-break:break-all">
      Se o botão não funcionar, abra: <a href="${e(link)}" style="color:#0082c9">${e(link)}</a>
    </p>
  </div>
</div>`;
}
