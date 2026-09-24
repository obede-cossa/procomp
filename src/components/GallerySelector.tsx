"use client";

import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { t } from "@/lib/i18n";

/**
 * The picture gallery on a product page.
 *
 * The images are the easy part; what makes it a gallery is the chrome around
 * them — a tinted ground so a product shot on white has an edge, arrows at the
 * frame to step through without aiming at a 56px target, and thumbnails sized
 * to their content rather than stretched across the column.
 *
 * Product shots arrive on white and are `object-contain`, never `cover`:
 * cropping a cartridge box to fill a square cuts off the model number, which is
 * the one thing the customer came to check.
 */
export function GallerySelector({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const thumbsRef = useRef<HTMLUListElement>(null);
  const index = Math.min(active, images.length - 1);

  const go = (next: number) => {
    setActive(Math.max(0, Math.min(images.length - 1, next)));
  };

  // With more thumbnails than fit, stepping with the arrows has to drag the
  // strip along or the selected one ends up off-screen behind the scroll.
  useEffect(() => {
    const strip = thumbsRef.current;
    const current = strip?.children[index] as HTMLElement | undefined;
    current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [index]);

  return (
    /*
      The width cap lives here, not only in the page layout. A gallery whose
      size depends on whatever column it happens to land in is one bad grid
      template away from a 1,150px product photo, which is exactly what went
      wrong the first time: the old placeholder carried `max-w-72` and quietly
      hid the fact that the two-column layout was never applying.
    */
    <div
      className="flex w-full max-w-[22rem] flex-col gap-3"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          go(index - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          go(index + 1);
        }
      }}
    >
      <div className="relative">
        {/*
          White, not a tinted panel — and that is a decision about these assets,
          not a preference. Galleries that sit their product on a soft grey are
          showing cut-outs with transparency; every one of our 540 files is a
          JPEG shot on white, so a tinted frame just draws a grey border around
          a white square. The hairline and the soft shadow hold the edge instead,
          and the tint stays where it belongs: on the placeholder tile, where
          there is no white to clash with.
        */}
        <div
          className="relative aspect-square w-full overflow-hidden rounded-2xl border border-line
                     bg-white shadow-sm"
        >
          {/*
            Every frame is rendered and the inactive ones are faded out, rather
            than swapping one `src`. The browser then has all of them decoded
            after the first pass, so stepping through is instant instead of
            flashing an empty box on a slow connection.
          */}
          {images.map((src, i) => (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              key={src}
              src={src}
              alt={i === index ? name : ""}
              aria-hidden={i !== index}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className={[
                "absolute inset-0 size-full object-contain p-6 transition-opacity duration-200",
                i === index ? "opacity-100" : "opacity-0",
              ].join(" ")}
            />
          ))}
        </div>

        {/*
          Half-outside the frame from `md` up, where there is room in the gutter;
          tucked inside below it, because a 36px control hanging 18px past the
          edge of a 16px page gutter is how a phone gets a horizontal scrollbar.
        */}
        {index > 0 ? (
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label={t("product.previousPhoto")}
            className="absolute top-1/2 left-2 grid size-9 -translate-y-1/2 place-items-center
                       rounded-full border border-line bg-surface text-ink shadow-md
                       transition-colors hover:bg-surface-2 focus-visible:outline-2
                       focus-visible:outline-offset-2 focus-visible:outline-accent
                       md:left-0 md:-translate-x-1/2"
          >
            <Icon name="chevron" className="size-[18px] rotate-180" strokeWidth={2.2} />
          </button>
        ) : null}

        {index < images.length - 1 ? (
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label={t("product.nextPhoto")}
            className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center
                       rounded-full border border-line bg-surface text-ink shadow-md
                       transition-colors hover:bg-surface-2 focus-visible:outline-2
                       focus-visible:outline-offset-2 focus-visible:outline-accent
                       md:right-0 md:translate-x-1/2"
          >
            <Icon name="chevron" className="size-[18px]" strokeWidth={2.2} />
          </button>
        ) : null}
      </div>

      {/* Sized to the thumbnails, not stretched to the column: five photographs
          across a 20rem panel would each be a 60px smear of a white box. */}
      <ul ref={thumbsRef} className="no-bar flex gap-2 overflow-x-auto pb-0.5">
        {images.map((src, i) => {
          const selected = i === index;
          return (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={selected}
                aria-label={`${t("product.photo")} ${i + 1}`}
                className={[
                  "relative block size-14 overflow-hidden rounded-xl bg-white transition-all",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  selected
                    ? "ring-2 ring-brand"
                    : "opacity-55 ring-1 ring-line hover:opacity-100 hover:ring-line-strong",
                ].join(" ")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-contain p-1.5"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}