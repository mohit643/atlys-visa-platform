import { mockVisas } from "../data/mockData";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
const visualBySlug = new Map(mockVisas.map((visa) => [visa.slug, visa]));
const visualByCountry = new Map(mockVisas.map((visa) => [visa.countryName.toLowerCase(), visa]));
const additionalVisuals = {
  australia: { countryName: "Australia", flag: "🇦🇺", image: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1200&q=85" },
  "united-kingdom": { flag: "🇬🇧", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=85" }
};

let accessToken = null;
let refreshRequest = null;

export class ApiRequestError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.details = details;
  }
}

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearAccessToken() {
  setAccessToken(null);
}

async function readResponse(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiRequestError("The server returned an invalid response.", response.status);
  }
}

export async function refreshAccessToken() {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const response = await fetch(`${API_URL}/auth/refresh-token`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" }
      });
      const payload = await readResponse(response);
      if (!response.ok) {
        throw new ApiRequestError(payload?.message || "Your session has expired. Please sign in again.", response.status, payload?.errors);
      }
      const token = payload?.data?.accessToken;
      if (!token) throw new ApiRequestError("The server did not return an access token.", response.status);
      setAccessToken(token);
      return token;
    })().finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

async function performRequest(path, options, token, retryAuth) {
  const { body, headers: requestHeaders, skipAuth, retryAuth: _retryAuth, ...fetchOptions } = options;
  const headers = new Headers(requestHeaders || {});
  headers.set("Accept", "application/json");

  let requestBody = body;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && body !== null && !isFormData && typeof body !== "string") {
    headers.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  if (!skipAuth && token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...fetchOptions,
    body: requestBody,
    headers,
    credentials: "include",
    cache: "no-store"
  });
  const payload = await readResponse(response);

  if (response.status === 401 && retryAuth && path !== "/auth/refresh-token") {
    try {
      const renewedToken = await refreshAccessToken();
      return performRequest(path, options, renewedToken, false);
    } catch (error) {
      clearAccessToken();
      if (typeof window !== "undefined") window.dispatchEvent(new Event("visa-auth-expired"));
      throw error;
    }
  }
  if (!response.ok) {
    throw new ApiRequestError(payload?.message || `Request failed (${response.status}).`, response.status, payload?.errors);
  }
  return payload?.data ?? payload;
}

export function apiRequest(path, options = {}) {
  const token = options.skipAuth ? null : getAccessToken();
  const retryAuth = options.retryAuth !== false;
  return performRequest(path, options, token, retryAuth);
}

export async function loginUser(credentials) {
  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: credentials,
    skipAuth: true,
    retryAuth: false
  });
  setAccessToken(result.accessToken);
  return result.user;
}

export async function registerUser(details) {
  const result = await apiRequest("/auth/register", {
    method: "POST",
    body: details,
    skipAuth: true,
    retryAuth: false
  });
  setAccessToken(result.accessToken);
  return result.user;
}

export async function getCurrentUser() {
  return apiRequest("/auth/me");
}

export async function logoutUser() {
  try {
    await apiRequest("/auth/logout", { method: "POST" });
  } finally {
    clearAccessToken();
  }
}

function visualFor(visa) {
  return visualBySlug.get(visa.slug) || additionalVisuals[visa.slug] || {};
}

export function normalizeVisa(visa) {
  const visual = visualFor(visa);
  const fees = visa.fees || {};
  const validityDays = Number(visa.validityDays ?? visa.validity ?? 0);
  const maxStayDays = Number(visa.maxStayDays ?? visa.stayDays ?? 0);
  return {
    ...visa,
    image: visa.image || visual.image || "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85",
    flag: visa.flag || visual.flag || "🌍",
    category: visa.category || visual.category || "Visa",
    tagline: visa.tagline || visual.tagline || visa.description || `Explore visa options for ${visa.countryName}.`,
    id: String(visa._id || visa.id || ""),
    shortName: visa.shortName || visual.shortName || visa.countryName,
    validityDays,
    maxStayDays,
    validity: `${validityDays} days`,
    stayDays: maxStayDays,
    fees: {
      visaFee: Number(fees.visaFee || 0),
      serviceFee: Number(fees.serviceFee || 0),
      taxes: Number(fees.taxes || 0),
      currency: fees.currency || "INR"
    },
    requiredDocs: visa.requiredDocs || [],
    faqs: visa.faqs || [],
    rulesSourceUrl: visa.rulesSourceUrl || "",
    rulesLastVerifiedAt: visa.rulesLastVerifiedAt || null
  };
}

export function formatMoney(amount, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}

export async function getVisas(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.visaType) params.set("visaType", filters.visaType);
  const query = params.toString();
  const data = await apiRequest(`/visas${query ? `?${query}` : ""}`, { skipAuth: true });
  return (Array.isArray(data) ? data : []).map(normalizeVisa);
}

export async function getVisaBySlug(slug) {
  const visa = await apiRequest(`/visas/${encodeURIComponent(slug)}`, { skipAuth: true });
  return normalizeVisa(visa);
}

function dateOnly(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function normalizeApplication(application, applicantName = "") {
  const owner = application.userId && typeof application.userId === "object" ? application.userId : null;
  const coTravelers = application.coTravelers || [];
  const documents = (application.documents || []).map((document) => {
    const travelerIndex = Number(document.travelerIndex || 0);
    return {
      ...document,
      id: String(document._id || document.id || ""),
      travelerIndex,
      traveler: travelerIndex === 0 ? owner?.name || applicantName || "Primary traveler" : coTravelers[travelerIndex - 1]?.name || `Traveler ${travelerIndex + 1}`,
      status: document.status || "PENDING"
    };
  });
  const fee = application.fee || {};
  const timeline = (application.timeline || []).map((item) => ({
    ...item,
    date: item.at || item.date,
    label: item.message || item.label || item.status
  }));
  const countryName = application.countryName || application.country || "Destination";
  const countrySlug = countryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const visual = visualByCountry.get(countryName.toLowerCase()) || additionalVisuals[countrySlug] || {};
  return {
    ...application,
    flag: visual.flag || "🌍",
    image: visual.image,
    shortName: visual.shortName || countryName,
    id: String(application._id || application.id || ""),
    userId: String(owner?._id || application.userId || ""),
    applicantName: owner?.name || applicantName || application.applicantName || "Traveler",
    applicantEmail: owner?.email || application.applicantEmail || "",
    country: countryName,
    countryName,
    countrySlug,
    flag: visual.flag || "🌍",
    fee: Number(fee.total ?? application.fee ?? 0),
    feeDetails: typeof application.fee === "object" ? {
      visaFee: Number(fee.visaFee || 0),
      serviceFee: Number(fee.serviceFee || 0),
      taxes: Number(fee.taxes || 0),
      currency: fee.currency || application.currency || "INR"
    } : null,
    currency: fee.currency || application.currency || "INR",
    travelers: coTravelers.length + 1,
    travelDates: {
      departure: dateOnly(application.travelDates?.departure),
      return: dateOnly(application.travelDates?.return)
    },
    documents,
    timeline,
    promisedDeliveryDate: application.promisedDeliveryDate,
    approvedVisaPdfUrl: application.approvedVisaPdfUrl
  };
}

async function normalizeApplications(items, applicantName) {
  return (Array.isArray(items) ? items : []).map((item) => normalizeApplication(item, applicantName));
}

export async function getApplications(userId, applicantName = "") {
  const route = userId ? "/applications/my-applications" : "/admin/applications";
  const data = await apiRequest(route);
  return normalizeApplications(data, applicantName);
}

export async function getApplication(applicationId) {
  const data = await apiRequest(`/applications/${encodeURIComponent(applicationId)}`);
  return normalizeApplication(data);
}

export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest("/upload/document", { method: "POST", body: formData });
}

export async function extractPassport(document) {
  return apiRequest("/ai/extract-passport", {
    method: "POST",
    body: { publicId: document.publicId, format: document.format }
  });
}

export async function processPhoto(document) {
  return apiRequest("/ai/process-photo", {
    method: "POST",
    body: { publicId: document.publicId, format: document.format }
  });
}

export async function submitApplication(application) {
  const data = await apiRequest("/applications", {
    method: "POST",
    body: {
      countryVisaId: application.countryVisaId,
      travelDates: application.travelDates,
      coTravelers: application.coTravelers || [],
      documents: application.documents || []
    }
  });
  return normalizeApplication(data);
}

export async function updateApplication(applicationId, updates) {
  const body = {};
  for (const key of ["travelDates", "coTravelers", "documents"]) {
    if (updates[key] !== undefined) body[key] = updates[key];
  }
  const data = await apiRequest(`/applications/${encodeURIComponent(applicationId)}`, { method: "PUT", body });
  return normalizeApplication(data);
}

export async function claimRefund(applicationId) {
  return apiRequest("/payments/claim-refund", { method: "POST", body: { applicationId } });
}

export async function verifyDocument(applicationId, documentId, decision, rejectionReason = "") {
  const body = { documentId, decision };
  if (decision === "REJECTED") body.rejectionReason = rejectionReason;
  const data = await apiRequest(`/admin/applications/${encodeURIComponent(applicationId)}/verify-doc`, { method: "PATCH", body });
  return normalizeApplication(data);
}

export async function updateApplicationStatus(applicationId, status, approvedVisaPdfUrl) {
  const body = { status };
  if (approvedVisaPdfUrl) body.approvedVisaPdfUrl = approvedVisaPdfUrl;
  const data = await apiRequest(`/admin/applications/${encodeURIComponent(applicationId)}/status`, { method: "PATCH", body });
  return normalizeApplication(data);
}

export async function createOrder(applicationId) {
  return apiRequest("/payments/create-order", { method: "POST", body: { applicationId } });
}

function loadRazorpay() {
  if (typeof window === "undefined") return Promise.reject(new Error("Checkout is only available in a browser."));
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the secure payment checkout."));
    document.body.appendChild(script);
  });
}

export async function payApplication(applicationId) {
  const order = await createOrder(applicationId);
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "TripPermit",
      description: "Visa application processing",
      order_id: order.orderId,
      handler: async (payment) => {
        try {
          resolve(await apiRequest("/payments/verify", {
            method: "POST",
            body: {
              applicationId,
              razorpay_order_id: payment.razorpay_order_id,
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_signature: payment.razorpay_signature
            }
          }));
        } catch (error) {
          reject(error);
        }
      },
      modal: { ondismiss: () => reject(new Error("Checkout was closed before payment completed.")) },
      theme: { color: "#2563eb" }
    });
    checkout.on("payment.failed", (event) => {
      reject(new Error(event?.error?.description || "Payment could not be completed."));
    });
    checkout.open();
  });
}

export async function getAnalytics() {
  const data = await apiRequest("/admin/analytics");
  return {
    ...data,
    revenue: Number(data.totalRevenue || 0),
    currency: data.currency || "INR"
  };
}

export async function getAgents() {
  const data = await apiRequest("/admin/agents");
  return (Array.isArray(data) ? data : []).map((agent) => ({
    ...agent,
    id: String(agent._id || agent.id || ""),
    avatar: agent.name?.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "AG"
  }));
}

export async function createAgent(agent) {
  return apiRequest("/admin/create-agent", { method: "POST", body: agent });
}

export async function getRefundRequests() {
  return apiRequest("/admin/payments/refund-requests");
}

export async function approveRefund(transactionId) {
  return apiRequest(`/admin/payments/${encodeURIComponent(transactionId)}/approve-refund`, { method: "POST" });
}

export async function saveVisa(visa) {
  const body = {
    countryName: visa.countryName,
    countryCode: visa.countryCode,
    slug: visa.slug,
    visaType: visa.visaType,
    description: visa.description || `${visa.visaType} travel authorization for ${visa.countryName}.`,
    fees: visa.fees,
    processingHours: Number(visa.processingHours),
    validityDays: Number(visa.validityDays),
    maxStayDays: Number(visa.maxStayDays),
    requiredDocs: visa.requiredDocs || [],
    faqs: visa.faqs || [],
    ...(visa.rulesSourceUrl ? { rulesSourceUrl: visa.rulesSourceUrl } : {}),
    ...(visa.rulesLastVerifiedAt ? { rulesLastVerifiedAt: visa.rulesLastVerifiedAt } : {}),
    isActive: visa.isActive !== false
  };
  const route = visa.id ? `/admin/visas/${encodeURIComponent(visa.id)}` : "/admin/visas";
  return apiRequest(route, { method: visa.id ? "PUT" : "POST", body });
}

export async function getCountries() {
  return apiRequest("/countries", { skipAuth: true });
}

export async function createQuote(quote) {
  return apiRequest("/quotes", { method: "POST", body: quote });
}

function normalizeSavedTraveller(traveller) {
  return {
    ...traveller,
    id: String(traveller._id || traveller.id || ""),
    name: [traveller.firstName, traveller.lastName].filter(Boolean).join(" ")
  };
}

export async function getSavedTravellers() {
  const travellers = await apiRequest("/travellers");
  return (Array.isArray(travellers) ? travellers : []).map(normalizeSavedTraveller);
}

export async function saveTraveller(traveller) {
  await apiRequest("/travellers", {
    method: "POST",
    body: {
      firstName: traveller.firstName,
      lastName: traveller.lastName,
      passportNumber: traveller.passportNumber,
      dob: traveller.dob,
      expiryDate: traveller.expiryDate,
      nationality: traveller.nationality,
      guardianConsent: Boolean(traveller.guardianConsent)
    }
  });
  return getSavedTravellers();
}

export async function getDocumentVault() {
  const documents = await apiRequest("/documents");
  return Array.isArray(documents) ? documents : [];
}

export async function createPrivacyRequest(requestType, consentGiven) {
  return apiRequest("/privacy/requests", {
    method: "POST",
    body: { requestType, consentGiven }
  });
}

export async function getSupportAvailability() {
  return apiRequest("/support/availability", { skipAuth: true });
}

export async function createSupportTicket({ channel = "CHAT", subject, message, consentGiven = false, applicationId }) {
  return apiRequest("/support/tickets", {
    method: "POST",
    body: { channel, subject, message, consentGiven, ...(applicationId ? { applicationId } : {}) }
  });
}

export async function requestSupportContact({ channel, contact, consentGiven }) {
  const normalizedChannel = channel === "WhatsApp" ? "WHATSAPP" : channel === "Call" ? "CALL" : null;
  if (!normalizedChannel) throw new Error("Choose a supported contact option.");
  if (!consentGiven) throw new Error("Consent is required before sharing contact details.");
  if (typeof contact !== "string" || !contact.trim()) throw new Error("Enter your contact detail.");
  return createSupportTicket({
    channel: normalizedChannel,
    subject: `${channel} contact request`,
    message: `Please contact me using this number: ${contact.trim()}`,
    consentGiven
  });
}

export async function saveApplicationDraftData(applicationId, draft) {
  if (typeof window === "undefined") throw new Error("Application draft details are only available in a browser.");
  const key = `trippermit-draft-${applicationId}`;
  let existing = {};
  try {
    existing = JSON.parse(window.localStorage.getItem(key) || "{}");
  } catch {
    existing = {};
  }
  const next = { ...existing, ...draft };
  window.localStorage.setItem(key, JSON.stringify(next));
  return next;
}

export async function getApplicationDraftData(applicationId) {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(`trippermit-draft-${applicationId}`) || "{}");
  } catch {
    return {};
  }
}

let assistantSession = null;

async function createAssistantSession(profile) {
  const data = await apiRequest("/assistant/sessions", {
    method: "POST",
    body: { tripProfile: profile }
  });
  assistantSession = { id: data.sessionId, token: data.sessionToken || null };
  return assistantSession;
}

export async function requestAssistant({ message, profile = {}, handover = false }) {
  const tripProfile = {
    passport: profile.passport,
    residence: profile.residence,
    destination: profile.destination,
    purpose: profile.purpose,
    travellers: Number(profile.travellers || 1),
    ...(profile.travelDate ? { travelDates: { arrival: profile.travelDate } } : {})
  };
  if (!assistantSession) await createAssistantSession(tripProfile);
  const send = () => apiRequest(`/assistant/sessions/${encodeURIComponent(assistantSession.id)}/messages`, {
    method: "POST",
    headers: assistantSession.token ? { "X-Assistant-Session-Token": assistantSession.token } : {},
    body: { message, tripProfile, handover }
  });
  let response;
  try {
    response = await send();
  } catch (error) {
    if (error.status !== 404) throw error;
    assistantSession = null;
    await createAssistantSession(tripProfile);
    response = await send();
  }
  return {
    ...response,
    answer: response.message?.content || "",
    handover: response.status === "HANDED_OVER"
  };
}

export async function runPublicTool(tool, input = {}) {
  if (tool === "photo") {
    if (!input.file) throw new Error("Choose a JPG or PNG photo.");
    const formData = new FormData();
    formData.append("file", input.file);
    const result = await apiRequest("/tools/photo", { method: "POST", body: formData, skipAuth: true });
    return {
      ...result,
      message: result.compliance?.issues?.length
        ? result.compliance.issues.join(" ")
        : result.compliance?.compliant
          ? "The photo looks suitable for a manual requirements review."
          : "Automated photo analysis is unavailable; manual review is recommended."
    };
  }
  if (tool === "document") {
    const result = await apiRequest("/tools/requirements", {
      method: "POST",
      body: { destinationSlug: input.destinationSlug, documents: input.documents || [] },
      skipAuth: true
    });
    return { ...result, message: result.missingDocuments.length
      ? `Documents to prepare: ${result.missingDocuments.join(", ")}`
      : "The listed required documents are present in your checklist." };
  }
  if (tool === "eligibility") {
    const result = await apiRequest("/tools/precheck", {
      method: "POST",
      body: input,
      skipAuth: true
    });
    return {
      ...result,
      message: `${result.preparationStatus.replaceAll("_", " ")}. ${result.missingDocuments.length ? `Still to prepare: ${result.missingDocuments.join(", ")}.` : "Review the destination requirements before you travel."}`
    };
  }
  throw new Error("Choose one of the available tools.");
}

export async function analyzeRecovery({ destination, text, file }) {
  let documentPublicId;
  if (file) {
    const uploaded = await uploadDocument(file);
    documentPublicId = uploaded.publicId;
  }
  const result = await apiRequest("/recovery", {
    method: "POST",
    body: {
      destinationCountry: destination,
      refusalText: text,
      ...(documentPublicId ? { documentPublicId } : {})
    }
  });
  return {
    ...result,
    reason: result.aiAnalysis?.quotedReasons?.join("\n") || "No specific quoted reason could be extracted. Review the original refusal letter.",
    suggestions: result.aiAnalysis?.suggestedFixes || [],
    disclaimer: result.aiAnalysis?.disclaimer || "",
    guaranteed: false
  };
}
