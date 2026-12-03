// Checks for what the browser sends. A problem throws an InputError, and the
// error handler in app.js turns it into an answer like
// { "error": "Please enter the title." } that the page shows to the user.

// Must match the ENUM columns in the database/*.sql files.
const ENROLLEE_TYPES = ["new", "transferee", "returnee"];
const ROLES = ["student", "staff", "admin"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
    this.userMessage = message;
  }
}

// A text field, trimmed. "label" names the field in error messages.
function text(body, field, { label, required = false, max = 255 }) {
  const value = body[field];
  if (value === undefined || value === null || value === "") {
    if (required) throw new InputError(`Please enter the ${label.toLowerCase()}.`);
    return "";
  }
  if (typeof value !== "string") throw new InputError(`${label} must be text.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new InputError(`Please enter the ${label.toLowerCase()}.`);
  if (trimmed.length > max) throw new InputError(`${label} must be ${max} characters or fewer.`);
  return trimmed;
}

// A value that must be one of a fixed list, e.g. a role.
function oneOf(value, allowed, message) {
  if (!allowed.includes(value)) throw new InputError(message);
  return value;
}

// A true/false switch, e.g. { "checked": true }.
function yesNo(value, message) {
  if (typeof value !== "boolean") throw new InputError(message);
  return value;
}

// The number at the end of a URL like /api/staff/steps/12. Anything that is
// not a whole number can't be a real record, so it counts as "not found".
function parseId(value, what) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || String(number) !== value) {
    throw new InputError(`${what} not found.`, 404);
  }
  return number;
}

module.exports = { ENROLLEE_TYPES, ROLES, EMAIL_PATTERN, InputError, text, oneOf, yesNo, parseId };
