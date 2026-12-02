import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "./src/models/User.js";
import CountryVisa from "./src/models/CountryVisa.js";

const users = [
  {
    name: "Atlys Super Admin",
    email: "admin@atlys.com",
    password: "Admin@123",
    role: "ADMIN"
  },
  {
    name: "Atlys Operations Agent",
    email: "agent@atlys.com",
    password: "Agent@123",
    role: "AGENT"
  },
  {
    name: "Demo Customer",
    email: "user@atlys.com",
    password: "User@123",
    role: "USER",
    nationality: "IND"
  }
];

const visas = [
  {
    countryName: "United Arab Emirates",
    countryCode: "AE",
    slug: "uae",
    visaType: "Tourist e-Visa",
    description: "A single-entry tourist visa for travelers visiting the UAE for leisure, family visits, or short-term tourism.",
    fees: { visaFee: 6800, serviceFee: 1200, taxes: 800, currency: "INR" },
    processingHours: 48,
    validityDays: 60,
    maxStayDays: 30,
    requiredDocs: ["Passport bio page", "Recent passport photograph", "Return flight itinerary", "Proof of accommodation"],
    faqs: [
      { question: "How long can I stay in the UAE?", answer: "This sample tourist visa permits a stay of up to 30 days within its 60-day validity period." },
      { question: "How long does processing take?", answer: "Most complete applications are processed within approximately 48 hours. Actual processing may vary." },
      { question: "Do I need a confirmed return ticket?", answer: "A return or onward itinerary is commonly requested as supporting travel evidence." }
    ]
  },
  {
    countryName: "Thailand",
    countryCode: "TH",
    slug: "thailand",
    visaType: "Tourist e-Visa",
    description: "A single-entry visitor visa for holidays, family visits, and other short tourism stays in Thailand.",
    fees: { visaFee: 2500, serviceFee: 900, taxes: 600, currency: "INR" },
    processingHours: 72,
    validityDays: 90,
    maxStayDays: 60,
    requiredDocs: ["Passport bio page", "Recent passport photograph", "Return flight itinerary", "Accommodation details", "Recent bank statement"],
    faqs: [
      { question: "What is the maximum stay?", answer: "The sample tourist visa allows a stay of up to 60 days, subject to the visa issued." },
      { question: "Can I apply with a tentative itinerary?", answer: "Applicants should provide a reasonable travel plan and supporting documents requested for their case." },
      { question: "When should I apply?", answer: "Apply well before departure to allow time for review and any additional document requests." }
    ]
  },
  {
    countryName: "Australia",
    countryCode: "AU",
    slug: "australia",
    visaType: "Visitor Visa (subclass 600)",
    description: "A visitor visa application for tourism, visiting family or friends, and other permitted short-term visitor activities.",
    fees: { visaFee: 15500, serviceFee: 1800, taxes: 1200, currency: "INR" },
    processingHours: 720,
    validityDays: 365,
    maxStayDays: 90,
    requiredDocs: ["Passport bio page", "Recent passport photograph", "Purpose-of-travel statement", "Proof of funds", "Employment or study evidence", "Proposed itinerary"],
    faqs: [
      { question: "How long does an Australian visitor visa take?", answer: "Processing times vary by application and may take several weeks. The estimate shown is not a guarantee." },
      { question: "Does the visa allow a 90-day stay?", answer: "The permitted stay is determined by the visa grant. This configuration uses 90 days as its example maximum." },
      { question: "Can I work on a visitor visa?", answer: "Visitor visas do not generally permit work. Review the conditions on your individual visa grant." }
    ]
  },
  {
    countryName: "Japan",
    countryCode: "JP",
    slug: "japan",
    visaType: "Temporary Visitor e-Visa",
    description: "A short-stay visitor visa for tourism and eligible temporary visits to Japan.",
    fees: { visaFee: 3000, serviceFee: 1100, taxes: 800, currency: "INR" },
    processingHours: 72,
    validityDays: 90,
    maxStayDays: 30,
    requiredDocs: ["Passport bio page", "Recent passport photograph", "Day-by-day travel itinerary", "Flight details", "Proof of financial means"],
    faqs: [
      { question: "What is the visa validity?", answer: "This sample configuration is valid for 90 days and permits a stay of up to 30 days." },
      { question: "Do I need to submit an itinerary?", answer: "A planned itinerary is commonly required for a temporary visitor application." },
      { question: "Can I use the visa for work?", answer: "No. A temporary visitor visa does not permit paid employment in Japan." }
    ]
  },
  {
    countryName: "Singapore",
    countryCode: "SG",
    slug: "singapore",
    visaType: "Tourist Entry Visa",
    description: "A visitor visa configuration for short tourism and social visits to Singapore.",
    fees: { visaFee: 2100, serviceFee: 1000, taxes: 700, currency: "INR" },
    processingHours: 72,
    validityDays: 63,
    maxStayDays: 30,
    requiredDocs: ["Passport bio page", "Recent passport photograph", "Travel itinerary", "Accommodation details", "Proof of sufficient funds"],
    faqs: [
      { question: "How long can I stay in Singapore?", answer: "The length of stay is set by the immigration officer at entry. This sample configuration lists a maximum of 30 days." },
      { question: "When should I apply?", answer: "Applications are commonly submitted within the weeks before travel; avoid leaving it until the last minute." },
      { question: "Is the visa valid for multiple entries?", answer: "Entry conditions depend on the visa issued and should be checked on the actual visa." }
    ]
  },
  {
    countryName: "United Kingdom",
    countryCode: "GB",
    slug: "united-kingdom",
    visaType: "Standard Visitor Visa",
    description: "A visitor visa for tourism, visiting friends or family, and other activities permitted under the UK Standard Visitor route.",
    fees: { visaFee: 12000, serviceFee: 1800, taxes: 1200, currency: "INR" },
    processingHours: 360,
    validityDays: 180,
    maxStayDays: 180,
    requiredDocs: ["Passport bio page", "Recent passport photograph", "Travel itinerary", "Proof of funds", "Employment or study evidence", "Accommodation details"],
    faqs: [
      { question: "How long can I visit the UK?", answer: "A standard visitor can usually visit for up to six months, subject to the conditions on the visa." },
      { question: "Will I need to attend an appointment?", answer: "Applicants generally provide biometrics at a visa application centre." },
      { question: "Can I work during my visit?", answer: "The Standard Visitor route does not generally permit employment in the UK." }
    ]
  }
];

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    throw new Error("Refusing to clear production collections without ALLOW_DESTRUCTIVE_SEED=true");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const hashedUsers = await Promise.all(users.map(async ({ password, ...user }) => ({
    ...user,
    password: await bcrypt.hash(password, 12)
  })));

  await User.deleteMany({});
  await CountryVisa.deleteMany({});
  await User.insertMany(hashedUsers);
  await CountryVisa.insertMany(visas);

  console.info(`Seeded ${hashedUsers.length} users and ${visas.length} country visa configurations.`);
}

try {
  await seed();
} catch (error) {
  console.error(`Database seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
