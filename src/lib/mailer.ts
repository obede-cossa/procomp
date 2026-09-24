import nodemailer, { type Transporter } from "nodemailer";

/**
 * SMTP, behind one function.
 *
 * Everything comes from the environment so the transport can change without
 * touching a call site — and so that when the company's relay is eventually
 * replaced by something else, this file is the only thing that moves.
 *
 * With SMTP_HOST unset it falls back to writing the messages to the console
 * instead of sending them. That is not a silent failure: it is how the flow is
 * developed and reviewed before anyone has credentials, and it logs loudly
 * enough that nobody ships it by accident.
 */

export interface Mensagem {
  to: string;
  cc?: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

let cached: Transporter | null = null;

function transporte(): Transporter | null {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  if (cached) return cached;

  const port = Number(process.env.SMTP_PORT ?? 587);

  cached = nodemailer.createTransport({
    host,
    port,
    /*
      587 is STARTTLS — the connection opens in the clear and upgrades — so
      `secure` is false there and true only on 465, which is TLS from the first
      byte. Setting secure:true on 587 is the classic misconfiguration: the
      handshake hangs until it times out, with no useful error.
    */
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
      : undefined,
    /*
      Internal relays very often have a self-signed or expired certificate. This
      allows one, because refusing would mean no mail at all on a network where
      the traffic never leaves the building — but it is the reason this must
      never be pointed at a transport outside the LAN without revisiting it.
    */
    tls: { rejectUnauthorized: process.env.SMTP_STRICT_TLS === "true" },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  return cached;
}

export function mailConfigurado(): boolean {
  return Boolean(process.env.SMTP_HOST);
}

export async function enviar(msg: Mensagem): Promise<void> {
  const from = process.env.SMTP_FROM ?? "loja@procomputers.co.mz";
  const t = transporte();

  if (!t) {
    console.warn(
      `[mailer] SMTP_HOST nao definido — email NAO enviado.\n` +
        `  para:    ${msg.to}\n` +
        `  assunto: ${msg.subject}\n` +
        `${msg.text}\n`,
    );
    return;
  }

  await t.sendMail({
    from,
    to: msg.to,
    ...(msg.cc ? { cc: msg.cc } : {}),
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
    ...(msg.replyTo ? { replyTo: msg.replyTo } : {}),
  });
}
