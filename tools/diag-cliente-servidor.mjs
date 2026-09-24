/*
  diag-cliente-servidor.mjs
  ---------------------------------------------------------------------------
  Encontra o import que está a arrastar `node:fs/promises` para o bundle do
  browser — a causa do panic do Turbopack em

      Failed to write app endpoint /produtos/[...ref]/page
      the chunking context does not support external modules (request: node:fs/promises)
      ... get_app_client_references_chunks ... BrowserChunkingContext

  Não adivinha nada: lê os ficheiros, resolve os imports, e imprime o CAMINHO
  completo de cada componente "use client" até um módulo que use `node:`.

  É .mjs de propósito e sem vergonha: só lê ficheiros como texto, não importa
  nada do projecto e não duplica lógica nenhuma tua. Corre-se com o node que já
  tens, sem instalar nada.

  USO, a partir da pasta `loja`:
      node diag-cliente-servidor.mjs
*/

import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve, dirname, relative } from "node:path";

const RAIZ = resolve("src");
const EXT = [".ts", ".tsx", ".js", ".jsx"];

/* ── 1. ler tudo ────────────────────────────────────────────────────────── */

async function listar(dir) {
  const saida = [];
  for (const nome of await readdir(dir)) {
    const caminho = join(dir, nome);
    const info = await stat(caminho);
    if (info.isDirectory()) saida.push(...(await listar(caminho)));
    else if (EXT.some((e) => nome.endsWith(e))) saida.push(caminho);
  }
  return saida;
}

let ficheiros;
try {
  ficheiros = await listar(RAIZ);
} catch {
  console.error(`\nNao encontrei a pasta "src" em ${process.cwd()}.`);
  console.error(`Corre isto de dentro da pasta "loja".\n`);
  process.exit(1);
}

const conteudo = new Map();
for (const f of ficheiros) conteudo.set(f, await readFile(f, "utf8"));

/* ── 2. classificar ─────────────────────────────────────────────────────── */

const clientes = new Set();
const usaNode = new Map(); // ficheiro -> o que importa

for (const [f, txt] of conteudo) {
  // "use client" só conta nas primeiras linhas, antes de qualquer import.
  const cabeca = txt.slice(0, 400);
  if (/^\s*(?:\/\*[\s\S]*?\*\/\s*)?["']use client["']/m.test(cabeca)) clientes.add(f);

  const nodeImports = [
    ...txt.matchAll(/from\s+["'](node:[^"']+)["']/g),
    ...txt.matchAll(/from\s+["'](fs|path|os|crypto|child_process|net|tls|dns|nodemailer)(?:\/[^"']*)?["']/g),
    ...txt.matchAll(/require\(\s*["'](node:[^"']+)["']\s*\)/g),
  ].map((m) => m[1]);

  if (nodeImports.length) usaNode.set(f, [...new Set(nodeImports)]);
}

/* ── 3. resolver imports ────────────────────────────────────────────────── */

function resolver(spec, deQue) {
  let base;
  if (spec.startsWith("@/")) base = join(RAIZ, spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(deQue), spec);
  else return null; // pacote npm

  for (const e of EXT) if (conteudo.has(base + e)) return base + e;
  for (const e of EXT) if (conteudo.has(join(base, "index" + e))) return join(base, "index" + e);
  return null;
}

const arestas = new Map();
for (const [f, txt] of conteudo) {
  const destinos = new Set();
  for (const m of txt.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
    // `import type { X } from "..."` é apagado na compilação e nunca entra no
    // bundle — contá-lo daria falsos positivos.
    const linha = txt.slice(Math.max(0, m.index - 30), m.index);
    if (/import\s+type\s*$|^\s*export\s+type\s*/.test(linha)) continue;
    const alvo = resolver(m[1], f);
    if (alvo) destinos.add(alvo);
  }
  arestas.set(f, destinos);
}

/* ── 4. caminhos cliente -> node: ───────────────────────────────────────── */

const r = (f) => relative(process.cwd(), f).replace(/\\/g, "/");

function caminhos(inicio) {
  const achados = [];
  const visto = new Set();
  const fila = [[inicio, [inicio]]];
  while (fila.length) {
    const [atual, trilho] = fila.shift();
    if (visto.has(atual)) continue;
    visto.add(atual);
    if (usaNode.has(atual)) {
      achados.push(trilho);
      continue; // não há razão para ir mais fundo
    }
    for (const prox of arestas.get(atual) ?? []) fila.push([prox, [...trilho, prox]]);
  }
  return achados;
}

console.log(`\nficheiros analisados: ${conteudo.size}`);
console.log(`componentes "use client": ${clientes.size}`);
for (const c of [...clientes].sort()) console.log(`   ${r(c)}`);

console.log(`\nmodulos que usam node:/fs/nodemailer: ${usaNode.size}`);
for (const [f, imps] of [...usaNode].sort()) console.log(`   ${r(f)}  <- ${imps.join(", ")}`);

console.log(`\n${"=".repeat(70)}`);
console.log("CAMINHOS CLIENTE -> NODE  (e isto que faz o Turbopack rebentar)");
console.log("=".repeat(70));

let encontrou = false;
for (const c of [...clientes].sort()) {
  for (const trilho of caminhos(c)) {
    encontrou = true;
    console.log("\n  " + trilho.map(r).join("\n    -> "));
    console.log("     motivo: " + usaNode.get(trilho[trilho.length - 1]).join(", "));
  }
}
if (!encontrou) {
  console.log("\n  NENHUM. O grafo esta limpo.");
  console.log("  Se o panic continuar, nao e um import de cliente — e cache.");
  console.log("  Mata todos os node, apaga .next, e arranca UMA vez.");
}

/* ── 5. o estado dos ficheiros da reserva ───────────────────────────────── */

console.log(`\n${"=".repeat(70)}`);
console.log("FICHEIROS DA RESERVA");
console.log("=".repeat(70));

for (const nome of ["lib/reserva-tipos.ts", "lib/reserva.ts", "lib/mailer.ts",
                    "components/ReserveForm.tsx", "app/api/reservas/route.ts"]) {
  const caminho = join(RAIZ, nome);
  console.log(`  ${conteudo.has(caminho) ? "existe " : "FALTA  "} src/${nome}`);
}

const form = join(RAIZ, "components/ReserveForm.tsx");
if (conteudo.has(form)) {
  console.log("\n  imports do ReserveForm:");
  for (const m of conteudo.get(form).matchAll(/^\s*import[^;]*?from\s+["']([^"']+)["']/gm)) {
    const mal = m[1] === "@/lib/reserva";
    console.log(`    ${mal ? "!! " : "   "}${m[1]}${mal ? "   <-- ESTE e o problema" : ""}`);
  }
}
console.log("");