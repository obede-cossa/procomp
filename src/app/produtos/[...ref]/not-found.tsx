import Link from "next/link";

import { t } from "@/lib/i18n";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <h1 className="text-lg font-semibold">{t("product.notFound")}</h1>
      <p className="text-sm text-ink-2">
        {t("product.notFoundBody")}
      </p>
      <Link
        href="/produtos"
        className="text-sm text-ink underline underline-offset-4"
      >
        {t("product.back")}
      </Link>
    </div>
  );
}
