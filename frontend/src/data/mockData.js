export const demoAccounts = [
  { id: "user-demo", name: "Priya Sharma", email: "priya@example.com", role: "USER", avatar: "PS" },
  { id: "agent-demo", name: "Alex Morgan", email: "alex@visa.test", role: "AGENT", avatar: "AM" },
  { id: "admin-demo", name: "Jordan Lee", email: "jordan@visa.test", role: "ADMIN", avatar: "JL" }
];

export const mockVisas = [
  {
    id: "visa-uae",
    slug: "uae",
    countryName: "United Arab Emirates",
    shortName: "UAE",
    flag: "🇦🇪",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=85",
    visaType: "e-Visa",
    tagline: "Big city energy, desert sunsets.",
    description: "Get your UAE tourist visa online with expert checks and a clear, predictable timeline.",
    validity: "60 days",
    stayDays: 30,
    processingHours: 48,
    fees: { visaFee: 82, serviceFee: 24, taxes: 8, currency: "USD" },
    requiredDocs: ["Passport", "Recent photo", "Flight details"],
    faqs: [
      { question: "How long does a UAE visa take?", answer: "Most applications are ready within 48 hours after all documents are approved." },
      { question: "How long can I stay?", answer: "This tourist visa allows a stay of up to 30 days, subject to the visa issued." },
      { question: "Do I need to visit an embassy?", answer: "No. The application and visa delivery are handled online." }
    ],
    category: "Popular"
  },
  {
    id: "visa-thailand",
    slug: "thailand",
    countryName: "Thailand",
    shortName: "Thailand",
    flag: "🇹🇭",
    image: "https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=1200&q=85",
    visaType: "e-Visa",
    tagline: "A little more beach, a lot less paperwork.",
    description: "Plan your Thailand escape with a guided online visa application.",
    validity: "90 days",
    stayDays: 60,
    processingHours: 72,
    fees: { visaFee: 48, serviceFee: 19, taxes: 7, currency: "USD" },
    requiredDocs: ["Passport", "Recent photo", "Proof of accommodation"],
    faqs: [
      { question: "Can I apply online?", answer: "Yes. Submit your details and supporting documents online." },
      { question: "How long is the visa valid?", answer: "The sample tourist visa is valid for 90 days with a stay of up to 60 days." }
    ],
    category: "Popular"
  },
  {
    id: "visa-singapore",
    slug: "singapore",
    countryName: "Singapore",
    shortName: "Singapore",
    flag: "🇸🇬",
    image: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=85",
    visaType: "e-Visa",
    tagline: "Make the most of every stopover.",
    description: "A smoother way to prepare your Singapore visitor visa documents.",
    validity: "63 days",
    stayDays: 30,
    processingHours: 72,
    fees: { visaFee: 36, serviceFee: 18, taxes: 6, currency: "USD" },
    requiredDocs: ["Passport", "Recent photo", "Travel itinerary"],
    faqs: [
      { question: "What do I need to apply?", answer: "A valid passport, recent photo and a basic travel itinerary." },
      { question: "Is the application fully online?", answer: "Yes, the demo journey is completed online." }
    ],
    category: "Popular"
  },
  {
    id: "visa-uk",
    slug: "united-kingdom",
    countryName: "United Kingdom",
    shortName: "United Kingdom",
    flag: "🇬🇧",
    image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=85",
    visaType: "Sticker",
    tagline: "Your next chapter starts across the pond.",
    description: "Get guided through your UK visitor visa application from one simple dashboard.",
    validity: "Up to 6 months",
    stayDays: 180,
    processingHours: 120,
    fees: { visaFee: 142, serviceFee: 38, taxes: 12, currency: "USD" },
    requiredDocs: ["Passport", "Recent photo", "Bank statement", "Travel itinerary"],
    faqs: [
      { question: "Will I need an appointment?", answer: "Some applicants may need to attend a biometrics appointment." },
      { question: "Can I save my application?", answer: "Yes. Your draft is saved locally in this demo." }
    ],
    category: "Long haul"
  },
  {
    id: "visa-us",
    slug: "united-states",
    countryName: "United States",
    shortName: "United States",
    flag: "🇺🇸",
    image: "https://images.unsplash.com/photo-1485738422979-f5c462d49f74?auto=format&fit=crop&w=1200&q=85",
    visaType: "Sticker",
    tagline: "Big plans deserve a clear first step.",
    description: "Prepare your US visitor visa application with a calm, guided checklist.",
    validity: "Up to 10 years",
    stayDays: 180,
    processingHours: 168,
    fees: { visaFee: 185, serviceFee: 42, taxes: 13, currency: "USD" },
    requiredDocs: ["Passport", "Recent photo", "Employment details", "Travel itinerary"],
    faqs: [
      { question: "Is an interview required?", answer: "An interview may be required depending on your situation." },
      { question: "Does the visa guarantee entry?", answer: "No. Entry is determined by the border authorities." }
    ],
    category: "Long haul"
  },
  {
    id: "visa-japan",
    slug: "japan",
    countryName: "Japan",
    shortName: "Japan",
    flag: "🇯🇵",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=85",
    visaType: "e-Visa",
    tagline: "A thousand little reasons to go.",
    description: "Get your Japan travel documents organized with smart checks and expert support.",
    validity: "90 days",
    stayDays: 30,
    processingHours: 72,
    fees: { visaFee: 42, serviceFee: 22, taxes: 6, currency: "USD" },
    requiredDocs: ["Passport", "Recent photo", "Daily itinerary"],
    faqs: [
      { question: "Can I apply for a family?", answer: "You can add co-travelers and organize each traveler's documents." },
      { question: "How long can I stay?", answer: "The sample visitor visa permits up to 30 days per stay." }
    ],
    category: "Popular"
  },
  {
    id: "visa-vietnam",
    slug: "vietnam",
    countryName: "Vietnam",
    shortName: "Vietnam",
    flag: "🇻🇳",
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=85",
    visaType: "e-Visa",
    tagline: "Trade your inbox for limestone cliffs.",
    description: "A simple digital application for your next Vietnam adventure.",
    validity: "90 days",
    stayDays: 90,
    processingHours: 72,
    fees: { visaFee: 38, serviceFee: 17, taxes: 5, currency: "USD" },
    requiredDocs: ["Passport", "Recent photo", "Arrival details"],
    faqs: [
      { question: "Is the e-visa single entry?", answer: "Entry conditions depend on the visa type issued to you." },
      { question: "What file types can I use?", answer: "The demo uploader accepts common image formats for passport and photo previews." }
    ],
    category: "Popular"
  },
  {
    id: "visa-malaysia",
    slug: "malaysia",
    countryName: "Malaysia",
    shortName: "Malaysia",
    flag: "🇲🇾",
    image: "https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1200&q=85",
    visaType: "Visa-Free",
    tagline: "A quick getaway, made even easier.",
    description: "Understand your Malaysia travel requirements before you take off.",
    validity: "90 days",
    stayDays: 90,
    processingHours: 24,
    fees: { visaFee: 0, serviceFee: 0, taxes: 0, currency: "USD" },
    requiredDocs: ["Passport", "Arrival details"],
    faqs: [
      { question: "Do I need a visa?", answer: "Visa requirements vary by passport. Always confirm your eligibility before travel." },
      { question: "Can I still use the checklist?", answer: "Yes. The document checklist helps you prepare for arrival." }
    ],
    category: "Visa-free"
  }
];

export const mockApplications = [
  {
    id: "app-demo-101",
    userId: "user-demo",
    applicantName: "Priya Sharma",
    country: "United Arab Emirates",
    countrySlug: "uae",
    flag: "🇦🇪",
    visaType: "Tourist e-Visa",
    travelDates: { departure: "2026-12-20", return: "2026-12-28" },
    travelers: 2,
    fee: 228,
    status: "PAID",
    createdAt: "2026-11-28T10:00:00.000Z",
    promisedDeliveryDate: "2026-12-10T10:00:00.000Z",
    documents: [
      { id: "doc-101", type: "Passport", traveler: "Priya Sharma", status: "PENDING" },
      { id: "doc-102", type: "Photo", traveler: "Priya Sharma", status: "VERIFIED" }
    ],
    timeline: [
      { status: "SUBMITTED", label: "Application submitted", date: "Nov 28, 2026", complete: true },
      { status: "AI_CHECK", label: "AI document check", date: "In review", complete: false },
      { status: "EMBASSY_SUBMITTED", label: "Embassy processing", date: "Up next", complete: false },
      { status: "APPROVED", label: "Visa approved", date: "Estimated Dec 10", complete: false }
    ]
  },
  {
    id: "app-demo-102",
    userId: "user-demo",
    applicantName: "Priya Sharma",
    country: "Japan",
    countrySlug: "japan",
    flag: "🇯🇵",
    visaType: "Visitor e-Visa",
    travelDates: { departure: "2026-09-10", return: "2026-09-22" },
    travelers: 1,
    fee: 70,
    status: "APPROVED",
    createdAt: "2026-08-03T08:30:00.000Z",
    promisedDeliveryDate: "2026-08-07T08:30:00.000Z",
    approvedVisaPdfUrl: "mock://visa-japan",
    documents: [{ id: "doc-201", type: "Passport", traveler: "Priya Sharma", status: "VERIFIED" }],
    timeline: [
      { status: "SUBMITTED", label: "Application submitted", date: "Aug 3, 2026", complete: true },
      { status: "AI_CHECK", label: "AI document check", date: "Aug 3, 2026", complete: true },
      { status: "EMBASSY_SUBMITTED", label: "Embassy processing", date: "Aug 4, 2026", complete: true },
      { status: "APPROVED", label: "Visa approved", date: "Aug 6, 2026", complete: true }
    ]
  },
  {
    id: "app-demo-103",
    userId: "user-demo",
    applicantName: "Priya Sharma",
    country: "United Kingdom",
    countrySlug: "united-kingdom",
    flag: "🇬🇧",
    visaType: "Standard Visitor",
    travelDates: { departure: "2026-07-14", return: "2026-07-24" },
    travelers: 1,
    fee: 192,
    status: "EMBASSY_SUBMITTED",
    createdAt: "2026-06-20T14:15:00.000Z",
    promisedDeliveryDate: "2026-06-25T14:15:00.000Z",
    documents: [{ id: "doc-301", type: "Passport", traveler: "Priya Sharma", status: "VERIFIED" }],
    timeline: [
      { status: "SUBMITTED", label: "Application submitted", date: "Jun 20, 2026", complete: true },
      { status: "AI_CHECK", label: "AI document check", date: "Jun 20, 2026", complete: true },
      { status: "EMBASSY_SUBMITTED", label: "Embassy processing", date: "Jun 21, 2026", complete: true },
      { status: "APPROVED", label: "Visa approved", date: "Delayed", complete: false }
    ]
  },
  {
    id: "app-demo-104",
    userId: "user-demo",
    applicantName: "Priya Sharma",
    country: "Thailand",
    countrySlug: "thailand",
    flag: "🇹🇭",
    visaType: "Tourist e-Visa",
    travelDates: { departure: "2026-10-02", return: "2026-10-12" },
    travelers: 1,
    fee: 74,
    status: "ACTION_REQUIRED",
    createdAt: "2026-09-12T09:00:00.000Z",
    promisedDeliveryDate: "2026-09-18T09:00:00.000Z",
    documents: [{ id: "doc-401", type: "Passport", traveler: "Priya Sharma", status: "REJECTED", rejectionReason: "Please upload a clearer passport photo." }],
    timeline: [
      { status: "SUBMITTED", label: "Application submitted", date: "Sep 12, 2026", complete: true },
      { status: "ACTION_REQUIRED", label: "New document needed", date: "Please re-upload", complete: false },
      { status: "EMBASSY_SUBMITTED", label: "Embassy processing", date: "Up next", complete: false },
      { status: "APPROVED", label: "Visa approved", date: "Pending", complete: false }
    ]
  },
  {
    id: "app-demo-105",
    userId: "other-user",
    applicantName: "Sam Rivera",
    country: "Singapore",
    countrySlug: "singapore",
    flag: "🇸🇬",
    visaType: "Visitor e-Visa",
    travelDates: { departure: "2026-12-16", return: "2026-12-22" },
    travelers: 1,
    fee: 60,
    status: "PAID",
    createdAt: "2026-12-01T10:00:00.000Z",
    promisedDeliveryDate: "2026-12-05T10:00:00.000Z",
    documents: [{ id: "doc-501", type: "Passport", traveler: "Sam Rivera", status: "PENDING" }],
    timeline: [
      { status: "SUBMITTED", label: "Application submitted", date: "Dec 1, 2026", complete: true },
      { status: "AI_CHECK", label: "AI document check", date: "In review", complete: false },
      { status: "EMBASSY_SUBMITTED", label: "Embassy processing", date: "Up next", complete: false },
      { status: "APPROVED", label: "Visa approved", date: "Pending", complete: false }
    ]
  }
];
