import "./globals.css";
import { AuthProvider } from "../context/AuthContext";

export const metadata = {
  title: {
    default: "TripPermit — Travel, without the paperwork",
    template: "%s | TripPermit"
  },
  description: "Plan your trip and apply for travel permits with clear requirements, document checks and expert support.",
  applicationName: "TripPermit",
  keywords: ["online visa application", "travel visa", "visa document check", "e-visa"],
  openGraph: {
    title: "Wayfare — Visas, made wonderfully simple",
    description: "Spend less time on paperwork and more time looking forward to your next trip.",
    type: "website"
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
