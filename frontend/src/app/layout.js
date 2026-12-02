import "./globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { AuthProvider } from "../context/AuthContext";

export const metadata = {
  title: {
    default: "Wayfare — Visas, made wonderfully simple",
    template: "%s | Wayfare"
  },
  description: "Apply for travel visas online with AI-powered document checks, clear timelines and friendly expert support.",
  applicationName: "Wayfare",
  keywords: ["online visa application", "travel visa", "visa document check", "e-visa"],
  openGraph: {
    title: "Wayfare — Visas, made wonderfully simple",
    description: "Spend less time on paperwork and more time looking forward to your next trip.",
    type: "website"
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main className="min-h-[65vh]">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
