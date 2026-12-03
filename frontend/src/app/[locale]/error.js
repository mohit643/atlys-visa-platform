"use client";

import { useEffect } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";

export default function LocaleError({ error, reset }) {
  useEffect(() => {
    console.error("TripPermit route failed to render.", error);
  }, [error]);

  return <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
    <Alert type="error" title="This page could not be loaded">{error.message || "An unexpected error occurred."}</Alert>
    <Button className="mt-4" onClick={() => reset()}>Try again</Button>
  </div>;
}
