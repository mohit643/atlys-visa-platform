import CountryVisa from "../models/CountryVisa.js";
import Quote from "../models/Quote.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { countries } from "../config/countries.js";
import { calculateLineItems } from "../services/pricing.service.js";

const QUOTE_LIFETIME_MS = 30 * 60 * 1000;

export const listCountries = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, {
    passportCountries: countries,
    residenceCountries: countries
  }));
});

export const createQuote = asyncHandler(async (req, res) => {
  const input = req.validated.body;
  const visa = await CountryVisa.findOne({ slug: input.destinationSlug, isActive: true });
  if (!visa) throw new ApiError(404, "Destination is not available for quoting");

  const lineItems = calculateLineItems(visa, input.travellerCount);
  const now = new Date();
  const estimatedDeliveryDate = new Date(now.getTime() + visa.processingHours * 60 * 60 * 1000);
  const expiresAt = new Date(now.getTime() + QUOTE_LIFETIME_MS);
  const quote = await Quote.create({
    userId: req.user?.id,
    passportCountry: input.passportCountry,
    residenceCountry: input.residenceCountry,
    destinationSlug: visa.slug,
    visaProductId: visa._id,
    travellerCount: input.travellerCount,
    deliverySpeed: input.deliverySpeed,
    lineItems,
    estimatedDeliveryDate,
    expiresAt
  });

  res.status(201).json(new ApiResponse(201, {
    quoteId: quote.id,
    passportCountry: quote.passportCountry,
    residenceCountry: quote.residenceCountry,
    destinationSlug: quote.destinationSlug,
    travellerCount: quote.travellerCount,
    deliverySpeed: quote.deliverySpeed,
    lineItems: quote.lineItems,
    estimatedDeliveryDate: quote.estimatedDeliveryDate,
    expiresAt: quote.expiresAt
  }, "Quote created"));
});
