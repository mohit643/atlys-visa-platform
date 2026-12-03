"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import {
  AssistantScreen,
  DestinationsScreen,
  RecoveryScreen,
  SignInScreen,
  VisaDetailScreen
} from "./DiscoveryScreens";
import {
  CheckoutScreen,
  ConfirmationScreen,
  DocumentsScreen,
  ReviewScreen,
  TravellersScreen
} from "./ApplicationScreens";
import {
  AdminReviewScreen,
  ApplicationsScreen,
  HelpScreen,
  ToolsScreen,
  TrackingScreen
} from "./AccountScreens";

function first(value) {
  return Array.isArray(value) ? value[0] : value || "";
}

export default function RouteScreens({ locale, segments, searchParams }) {
  const [section, second, third] = segments;
  if (section === "destinations" && !second) return <DestinationsScreen locale={locale} initialSearch={Object.fromEntries(Object.entries(searchParams).map(([key, value]) => [key, first(value)]))} />;
  if (section === "visa" && second && !third) return <VisaDetailScreen locale={locale} destination={second} />;
  if (section === "sign-in" && !second) return <SignInScreen locale={locale} returnTo={first(searchParams.returnTo)} />;
  if (section === "assistant" && !second) return <AssistantScreen locale={locale} />;
  if (section === "tools" && !second) return <ToolsScreen locale={locale} />;
  if (section === "help" && !second) return <HelpScreen locale={locale} />;
  if (section === "admin" && second === "review" && !third) return <AdminReviewScreen locale={locale} />;
  if (section === "apply" && second && third === "travellers") return <TravellersScreen locale={locale} id={second} />;
  if (section === "apply" && second && third === "documents") return <DocumentsScreen locale={locale} id={second} />;
  if (section === "apply" && second && third === "review") return <ReviewScreen locale={locale} id={second} />;
  if (section === "apply" && second && third === "checkout") return <CheckoutScreen locale={locale} id={second} />;
  if (section === "apply" && second && third === "confirmation") return <ConfirmationScreen locale={locale} id={second} />;
  if (section === "applications" && second === "recovery" && !third) return <RecoveryScreen locale={locale} />;
  if (section === "applications" && second && !third) return <TrackingScreen locale={locale} id={second} />;
  if (section === "applications" && !second) return <ApplicationsScreen locale={locale} />;
  return <div className="mx-auto max-w-2xl px-4 py-20 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><Compass size={22} /></span><h1 className="mt-4 text-2xl font-black text-ink">We couldn’t find that page</h1><p className="mt-2 text-sm text-muted">Check the address or return to the TripPermit home page.</p><Link href={`/${locale}`} className="mt-5 inline-flex min-h-11 items-center rounded-button bg-brand-600 px-4 text-sm font-bold text-white">Go to home</Link></div>;
}
