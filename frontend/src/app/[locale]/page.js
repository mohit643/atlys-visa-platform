import HomeLanding from "../../components/screens/HomeLanding";
import { getVisas } from "../../lib/api";
import { mockVisas } from "../../data/mockData";

export default async function HomePage({ params }) {
  const { locale } = await params;
  let destinations = mockVisas;
  let liveError = "";
  try {
    const liveVisas = await getVisas();
    if (liveVisas.length) destinations = liveVisas;
    else liveError = "Live availability returned no destinations. Showing sample destinations.";
  } catch {
    liveError = "Live availability could not be reached. Showing sample destinations.";
  }
  return <HomeLanding locale={locale} destinations={destinations.slice(0, 4)} liveError={liveError} />;
}
