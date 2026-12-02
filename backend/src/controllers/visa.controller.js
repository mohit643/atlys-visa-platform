import CountryVisa from "../models/CountryVisa.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listVisas = asyncHandler(async (req, res) => {
  const { search, visaType } = req.validated.query;
  const filter = { isActive: true };
  if (visaType) filter.visaType = new RegExp(`^${visaType.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { countryName: new RegExp(escaped, "i") },
      { visaType: new RegExp(escaped, "i") },
      { description: new RegExp(escaped, "i") }
    ];
  }
  const visas = await CountryVisa.find(filter).sort({ countryName: 1, visaType: 1 });
  res.json(new ApiResponse(200, visas));
});

export const getVisa = asyncHandler(async (req, res) => {
  const visa = await CountryVisa.findOne({ slug: req.validated.params.slug, isActive: true });
  if (!visa) throw new ApiError(404, "Visa configuration not found");
  res.json(new ApiResponse(200, visa));
});
