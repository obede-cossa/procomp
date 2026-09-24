import { ProductThumb } from "@/components/ProductThumb";
import { imagesFor } from "@/lib/images";

/**
 * The product page's pictures. PHC holds several per product — the JBL Stage
 * 320 has three — so a single image would throw away most of what exists.
 *
 * No JavaScript: the extra shots are laid out beneath the main one rather than
 * hidden behind a carousel. Three thumbnails in a row cost nothing, work with
 * scripting off, and a customer checking a cartridge against the box wants to
 * see all the angles at once rather than click through them.
 */
export function ProductGallery({
  name,
  productRef,
  productType,
}: {
  name: string;
  productRef: string;
  productType?: string | null;
}) {
  const images = imagesFor(productRef);

  // None, or only one: ProductThumb already handles both, including the
  // tinted-tile fallback for the ~97% of the catalogue with no photograph.
  if (images.length <= 1) {
    return (
      <ProductThumb
        name={name}
        productRef={productRef}
        productType={productType}
        size="detail"
      />
    );
  }

  const [main, ...rest] = images;

  return (
    <div className="flex w-full max-w-72 flex-col gap-2">
      <div className="relative aspect-square w-full overflow-hidden rounded-md border border-line bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={main}
          alt={name}
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain p-3"
        />
      </div>

      <ul className="grid grid-cols-4 gap-2">
        {rest.slice(0, 4).map((src, index) => (
          <li
            key={src}
            className="relative aspect-square overflow-hidden rounded border border-line bg-surface"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              /* The main image already names the product; these are the same
                 thing from another angle, so an empty alt keeps a screen
                 reader from reading the description five times. */
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-contain p-1"
            />
            <span className="sr-only">{index + 2}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
