import ApiError from "../utils/ApiError.js";

const VAT_RATE = 0.05;

function toCents(value) {
  const cents = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new ApiError(400, "Visa fee configuration is invalid");
  }
  return cents;
}

export function calculateLineItems(visa, travellerCount) {
  if (!Number.isInteger(travellerCount) || travellerCount < 1 || travellerCount > 20) {
    throw new ApiError(400, "Traveller count is invalid");
  }
  const visaFeeCents = toCents(visa.fees.visaFee) * travellerCount;
  const serviceFeeCents = toCents(visa.fees.serviceFee) * travellerCount;
  const vatAmountCents = Math.round((visaFeeCents + serviceFeeCents) * VAT_RATE);
  const totalCents = visaFeeCents + serviceFeeCents + vatAmountCents;
  if (![visaFeeCents, serviceFeeCents, vatAmountCents, totalCents].every(Number.isSafeInteger)) {
    throw new ApiError(400, "Visa fee configuration is invalid");
  }
  return {
    visaFee: visaFeeCents / 100,
    serviceFee: serviceFeeCents / 100,
    vatAmount: vatAmountCents / 100,
    total: totalCents / 100,
    currency: visa.fees.currency
  };
}
