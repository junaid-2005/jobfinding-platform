import { z } from "zod";
import { AppError } from "../lib/AppError.js";

const firstIssue = (error) => {
  const issue = error.issues?.[0];
  if (!issue) return "Invalid request.";
  const field = issue.path?.length ? `${issue.path.join(".")}: ` : "";
  return `${field}${issue.message}`;
};

/** validate({ params, query, body }): parsed values land on req.valid.* */
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const part of ["params", "query", "body"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) throw new AppError(400, firstIssue(result.error), "invalid_request");
    req.valid[part] = result.data;
  }
  next();
};

export { z };
