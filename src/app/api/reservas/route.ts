import { NextResponse } from "next/server";
import { cotarEntrega } from "@/lib/delivery";

import { packRole, packSaving } from "@/lib/setup";
import { shipsFree } from "@/lib/merchandising";
import { pickupAvailable } from "@/lib/stock";
import { getProduct } from "@/lib/api";
import { enviar, mailConfigurado } from "@/lib/mailer";
import {
  dentroDoLimite,
  emailCliente,
  emailVendas,
  normalizarTelefone,
  novoId,
  precisaTransferencia,
  registarEnvio,
  registarPedido,
  validar,
  type ItemValidado,
  type ReservaInput,
  type ReservaValida,
} from "@/lib/reserva";

/*
  Node, not Edge: nodemailer opens a TCP socket and the log writes to the
  filesystem. Neither exists in the Edge runtime.
*/
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VENDAS = process.env.RESERVAS_EMAIL ?? "";
const COPIA = "loja2@procomputers.co.mz";

/**
 * The client's address, as far as it can be known behind a proxy.
 *
 * `x-forwarded-for` is trivially spoofable by the client, so this is only good
 * enough for the crude rate limit it feeds — never for anything that matters.
 */
function ip(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "desconhecido";
}

export async function POST(request: Request) {
  let body: ReservaInput;
  try {
    body = (await request.json()) as ReservaInput;
  } catch {
    return NextResponse.json({ erro: "formato" }, { status: 400 });
  }

  if (!dentroDoLimite(ip(request))) {
    return NextResponse.json({ erro: "limite" }, { status: 429 });
  }

  const problema = validar(body);
  if (problema) {
    /*
      The honeypot gets a 200 with a success-shaped body on purpose. Telling a
      bot it was detected is free information; letting it believe it succeeded
      costs it a retry and tells it nothing.
    */
    if (problema === "bot") {
      return NextResponse.json({ id: novoId(), ok: true, precisaTransferencia: false });
    }
    return NextResponse.json({ erro: problema }, { status: 400 });
  }

  /*
    Every line is re-read here and everything the browser said about it is
    discarded. The cart knows references and quantities; the name, the price and
    whether it is at the counter come from the catalogue at this moment, because
    a price that arrives from a browser is a suggestion from a stranger.

    Fired together — at most 25 lookups, each cached for minutes on the API
    side, so this is a handful of milliseconds in practice.
  */
  const encontrados = await Promise.all(
    body.itens.map(async (item) => ({
      item,
      detalhe: await getProduct(item.ref.trim(), true),
    })),
  );

  const itens: ItemValidado[] = [];
  for (const { item, detalhe } of encontrados) {
    // One unavailable line fails the whole request rather than quietly dropping
    // it: a customer who asked for four colours and gets three has been given a
    // different order than the one they placed.
    if (!detalhe || !detalhe.product.inStock) {
      return NextResponse.json({ erro: "indisponivel", ref: item.ref }, { status: 409 });
    }
    itens.push({
      produto: detalhe.product,
      qty: item.qty,
      /* `availability` only ever carries pickup-enabled branches — the API
         joins vw_branches on pickup_enabled = 1 — so a row with units means
         this line can be collected today, and its absence means a transfer. */
      noBalcao: detalhe.availability.some(pickupAvailable),
    });
  }

  const descontoPack = packSaving(itens.map(i => ({ role: packRole(i.produto), price: i.produto.price, qty: i.qty })));
  const entrega = body.entrega && cotarEntrega(body.entrega.provincia);
  if (entrega && itens.every(i => shipsFree(i.produto.ref))) entrega.taxa = 0;
  const reserva: ReservaValida = {
    descontoPack,
    id: novoId(),
    criadoEm: new Date().toISOString(),
    nome: body.nome.trim(),
    telefone: normalizarTelefone(body.telefone)!,
    email: body.email.trim().toLowerCase(),
    nuit: body.nuit?.replace(/\s/g, "") || null,
    itens,
    ...(entrega && body.entrega ? { entrega: { ...entrega, morada: body.entrega.morada.trim() } } : {}),
  };

  // Written before anything is sent, so an SMTP outage costs a notification
  // and never the reservation itself.
  await registarPedido(reserva);

  if (!VENDAS) {
    console.error("[reservas] RESERVAS_EMAIL nao definido — ninguem foi avisado.");
    return NextResponse.json({ erro: "configuracao" }, { status: 500 });
  }

  /*
    Sales first, and the customer is only told "received" once that one is
    away. The order matters: the message to sales IS the reservation, and a
    customer who believes a request landed when nobody saw it is exactly the
    failure this design was chosen to avoid.
  */
  try {
    const paraVendas = emailVendas(reserva);
    await enviar({
      to: VENDAS,
      ...(VENDAS.trim().toLowerCase() !== COPIA ? { cc: COPIA } : {}),
      subject: paraVendas.subject,
      text: paraVendas.text,
      html: paraVendas.html,
      // Reply goes straight to the customer, so answering is one click.
      replyTo: reserva.email,
    });
    await registarEnvio(reserva.id, true);
  } catch (error) {
    const detalheErro = error instanceof Error ? error.message : String(error);
    console.error("[reservas] falhou o email para vendas:", detalheErro);
    await registarEnvio(reserva.id, false, detalheErro);
    return NextResponse.json({ erro: "envio" }, { status: 502 });
  }

  /*
    The customer's copy is a courtesy. It has already been recorded and sales
    already knows, so a failure here is logged and swallowed rather than shown
    as an error to someone whose request did in fact go through.
  */
  try {
    const paraCliente = emailCliente(reserva);
    await enviar({
      to: reserva.email,
      subject: paraCliente.subject,
      text: paraCliente.text,
      html: paraCliente.html,
      replyTo: VENDAS,
    });
  } catch (error) {
    console.error("[reservas] falhou a confirmacao ao cliente:", error);
  }

  return NextResponse.json({
    id: reserva.id,
    ok: true,
    precisaTransferencia: precisaTransferencia(reserva),
  });
}

/** A quick way to see whether the environment is actually wired up. */
export async function GET() {
  return NextResponse.json({
    smtp: mailConfigurado(),
    vendas: VENDAS ? "definido" : "EM FALTA",
    log: process.env.RESERVAS_LOG ?? "./data/reservas.jsonl",
  });
}
