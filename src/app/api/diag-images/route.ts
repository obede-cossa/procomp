import { hasImage, imageManifestReport, imagesFor } from "@/lib/images";
import { listProducts } from "@/lib/api";

/*
  Diagnostics for the image manifest. Temporary — delete it once images are
  working, or guard it, because it exposes server paths.

      /api/diag-imagens                     the manifest itself
      /api/diag-imagens?ref=PCOLJBLSTAGE320 resolution for one product

  This exists because "the filter is not working" has several causes that look
  identical from the outside: the folder read failing, the folder being read
  from the wrong working directory, filenames not matching references, or the
  build not containing the new code at all. Each produces a different answer
  here, so one request replaces a round of guessing.

  It deliberately uses the SAME functions the storefront uses. The coverage
  script in tools/ reimplements the resolution rule, so it can agree with
  itself and still disagree with the app — which is exactly the kind of bug
  that wastes an afternoon.
*/

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const report = imageManifestReport();
  const ref = new URL(request.url).searchParams.get("ref");

  if (ref) {
    return Response.json({
      ...report,
      ref,
      hasImage: hasImage(ref),
      urls: imagesFor(ref),
    });
  }

  // How many of the first 200 in-stock products resolve. If this is 0 the
  // manifest is empty or the names do not match; if it is ~200 the filter is
  // not being applied at all; anything in between is real coverage.
  let sample: unknown;
  try {
    const page = await listProducts({ pageSize: 200 });
    const withImage = page.items.filter((p) => hasImage(p.ref));
    sample = {
      productsChecked: page.items.length,
      productsWithImage: withImage.length,
      /* Refs the manifest missed. If these look like they SHOULD have files,
         compare them against sampleKeys above — that is where a prefix or
         separator mismatch shows up. */
      firstFewWithout: page.items
        .filter((p) => !hasImage(p.ref))
        .slice(0, 10)
        .map((p) => p.ref),
      firstFewWith: withImage.slice(0, 10).map((p) => ({
        ref: p.ref,
        urls: imagesFor(p.ref),
      })),
    };
  } catch (cause) {
    sample = { error: cause instanceof Error ? cause.message : String(cause) };
  }

  return Response.json({ ...report, sample });
}