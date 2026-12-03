import RouteScreens from "../../../components/screens/RouteScreens";
import { getVisaBySlug } from "../../../lib/api";

export async function generateMetadata({ params }) {
  const { segments = [] } = await params;
  if (segments[0] === "visa" && segments[1]) {
    try {
      const visa = await getVisaBySlug(segments[1]);
      return {
        title: `${visa.shortName} visa requirements and fees`,
        description: `${visa.tagline} Review documents, estimated processing time and fees for ${visa.countryName}.`
      };
    } catch {
      return { title: "Visa details | TripPermit" };
    }
  }
  const titles = {
    destinations: "Explore destinations",
    "sign-in": "Sign in",
    assistant: "AI trip check",
    applications: "My applications",
    tools: "Travel tools",
    help: "Help and policies",
    admin: "Operations review"
  };
  return { title: `${titles[segments[0]] || "Trip application"} | TripPermit` };
}

export default async function LocalizedRoutePage({ params, searchParams }) {
  const [{ locale, segments = [] }, query] = await Promise.all([params, searchParams]);
  return <RouteScreens locale={locale} segments={segments} searchParams={query || {}} />;
}
