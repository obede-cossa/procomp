"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon } from "@/components/Icon";

export interface HeroProduct {
  ref: string;
  name: string;
  brand: string;
  price: string;
  image: string;
  href: string;
}

const TONES = [
  "bg-[linear-gradient(125deg,#22252a_0%,#3d3a60_65%,#7b76ac_100%)]",
  "bg-[linear-gradient(125deg,#4f6c72_0%,#31535a_62%,#8cad56_145%)]",
  "bg-[linear-gradient(125deg,#55702e_0%,#789949_62%,#9b96b8_145%)]",
  "bg-[linear-gradient(125deg,#4a456f_0%,#7b76ac_60%,#8cad56_145%)]",
] as const;

export function HomeHero({ products }: { products: HeroProduct[] }) {
  const [active, setActive] = useState(0);
  const slides = products.length > 0 ? products : null;
  const count = slides?.length ?? 1;

  useEffect(() => {
    if (count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % count), 5000);
    return () => window.clearInterval(timer);
  }, [count]);

  const previous = () => setActive((active - 1 + count) % count);
  const next = () => setActive((active + 1) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Produtos em destaque"
      className="hero-stage relative overflow-hidden rounded-[1.6rem] bg-ink text-white shadow-2xl shadow-accent/20 ring-1 ring-white/10"
    >
      <div className="relative min-h-[31rem] sm:min-h-[34rem] lg:min-h-[32rem]">
        {slides ? slides.map((product, index) => (
          <article
            key={product.ref}
            aria-hidden={active !== index}
            className={`absolute inset-0 grid overflow-hidden transition-all duration-700 lg:grid-cols-[.82fr_1.18fr] ${
              active === index
                ? "pointer-events-auto translate-x-0 opacity-100"
                : "pointer-events-none translate-x-10 opacity-0"
            } ${TONES[index % TONES.length]}`}
          >
            <div className="relative z-10 flex flex-col px-6 pt-9 pb-[19rem] sm:px-10 sm:pt-11 lg:justify-center lg:px-14 lg:py-14">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white px-3 py-1 font-display text-[10px] font-extrabold tracking-[.12em] text-[#22252a] uppercase">
                  Em stock
                </span>
                <span className="font-display text-xs font-bold tracking-[.1em] text-white/75 uppercase">
                  {product.brand}
                </span>
              </div>
              <h1 className="line-clamp-4 max-w-[14ch] font-display text-[clamp(2rem,4.6vw,3.6rem)] leading-[1.01] font-extrabold tracking-[-.04em]">
                {product.name}
              </h1>
              <p className="mt-5 font-display text-[clamp(1.45rem,3vw,2.35rem)] font-extrabold tracking-tight text-white">
                {product.price}
              </p>
              <Link
                href={product.href}
                className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 font-display text-sm font-bold text-[#22252a] shadow-xl transition-transform hover:-translate-y-0.5"
              >
                Ver produto
                <Icon name="arrow" className="size-4" strokeWidth={2.2} />
              </Link>
            </div>

            <div className="pointer-events-none absolute right-0 bottom-0 h-[18rem] w-[92%] sm:h-[21rem] sm:w-[78%] lg:relative lg:h-full lg:w-full">
              <div className="absolute inset-3 overflow-hidden rounded-tl-[4rem] bg-white shadow-2xl lg:inset-y-7 lg:right-7 lg:left-0 lg:rounded-[3.5rem]">
                {/* Product photography is supplied by the local PHC image manifest. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.image}
                  alt={product.name}
                  className="absolute inset-0 size-full object-contain p-2 sm:p-4 lg:p-5"
                />
              </div>
              <div className="absolute top-0 right-2 grid size-20 place-items-center rounded-full bg-accent font-display text-center text-[10px] font-extrabold leading-tight text-white uppercase shadow-xl sm:size-24">
                Produto<br />real
              </div>
            </div>
          </article>
        )) : (
          <article className="absolute inset-0 flex flex-col justify-center bg-[linear-gradient(125deg,#22252a,#7b76ac)] px-8 sm:px-14">
            <p className="font-display text-xs font-bold tracking-[.14em] text-brand uppercase">ProComputers</p>
            <h1 className="mt-3 max-w-[12ch] font-display text-5xl font-extrabold tracking-tight">Tecnologia mais à frente.</h1>
            <p className="mt-4 max-w-lg text-white/75">Explora o catálogo, adiciona vários artigos ao carrinho e reserva tudo de uma vez.</p>
            <Link href="/produtos" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 font-display text-sm font-bold text-[#22252a]">
              Ver catálogo <Icon name="arrow" className="size-4" />
            </Link>
          </article>
        )}
      </div>

      {count > 1 ? (
        <div className="absolute right-5 bottom-5 left-5 z-20 flex items-center justify-between">
          <div className="flex gap-2">
            {products.map((product, index) => (
              <button
                key={product.ref}
                type="button"
                aria-label={`Mostrar ${product.name}`}
                aria-current={active === index}
                onClick={() => setActive(index)}
                className={`h-2 rounded-full transition-all ${active === index ? "w-9 bg-brand" : "w-2 bg-white/55 hover:bg-white"}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" aria-label="Produto anterior" onClick={previous} className="grid size-10 place-items-center rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/50">
              <Icon name="chevron" className="size-4 rotate-180" />
            </button>
            <button type="button" aria-label="Produto seguinte" onClick={next} className="grid size-10 place-items-center rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/50">
              <Icon name="chevron" className="size-4" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
