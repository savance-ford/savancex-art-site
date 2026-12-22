// Use fictional details in tests, including when reproducing browser autofill.
export const sampleDestination = {
  addressLine1: "123 Example Lane",
  addressLine2: "204",
  city: "Milwaukee",
  stateCode: "WI",
  postalCode: "53202",
  countryCode: "US",
} as const;

export const autofilledStreet = "123 Example Lane, Milwaukee, WI 53202, 204";
export const ambiguousStreet =
  "123 Example Lane, Milwaukee, WI 53202, use rear entrance";
