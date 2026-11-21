"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

export function CategoryNav({ children }: { children: React.ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = rail.current!;
    const update = () => setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); el.removeEventListener("scroll", update); };
  }, []);
  function move(sign: number) {
    const el = rail.current!;
    el.scrollBy({ left: sign * el.clientWidth * .68, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className="category-nav">
    {edges.left && <button type="button" aria-label="Categorias anteriores" onClick={() => move(-1)}><Icon name="chevron" className="size-4 rotate-180" /></button>}
    <div ref={rail} className="bf-nav no-bar">{children}</div>
    {edges.right && <button type="button" aria-label="Mais categorias" onClick={() => move(1)}><Icon name="chevron" className="size-4" /></button>}
  </div>;
}
