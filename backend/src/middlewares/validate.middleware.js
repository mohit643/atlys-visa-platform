import ApiError from "../utils/ApiError.js";
import mongoSanitize from "express-mongo-sanitize";

export default function validate(schema) {
  return (req, res, next) => {
    req.params = mongoSanitize.sanitize(req.params);
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query
    });
    if (!result.success) {
      return next(new ApiError(400, "Request validation failed", result.error.flatten()));
    }
    req.validated = result.data;
    next();
  };
}
