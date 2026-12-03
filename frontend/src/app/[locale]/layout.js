import { notFound } from "next/navigation";
import Nav from "../../components/ui/Nav";
import LocaleDocumentAttributes from "../../components/ui/LocaleDocumentAttributes";

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!["en", "ar"].includes(locale)) notFound();
  return (
    <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="min-h-screen">
      <LocaleDocumentAttributes locale={locale} />
      <Nav locale={locale} />
      <main className="min-h-[65vh]">{children}</main>
      <footer className="mt-16 border-t border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-7 text-xs text-muted sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <span>© 2026 TripPermit · Travel with clarity.</span>
          <span>Visa decisions are made by the relevant authorities.</span>
        </div>
      </footer>
    </div>
  );
}
