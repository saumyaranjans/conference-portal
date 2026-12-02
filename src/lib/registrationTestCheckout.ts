/**
 * Temporary, one-account $1 USD real checkout for an explicitly authorized
 * payment test. It is inactive unless the profile id and unexpired cutoff are
 * set in the production environment. The registration is excluded from revenue.
 */
export const ONE_TIME_USD_TEST_PRICE = {
  currency: "USD" as const,
  base: 1,
  discount: 0,
  amount: 1,
  tax: 0,
  total: 1,
  isMember: false,
};

export function hasOneTimeUsdTestCheckout(profileId: string): boolean {
  const allowedProfileId = process.env.GLOGIFT_ONE_TIME_USD_TEST_PROFILE_ID?.trim();
  const expiresAt = Date.parse(
    process.env.GLOGIFT_ONE_TIME_USD_TEST_EXPIRES_AT ?? ""
  );
  return (
    process.env.NODE_ENV === "production" &&
    !!allowedProfileId &&
    profileId === allowedProfileId &&
    Number.isFinite(expiresAt) &&
    expiresAt > Date.now()
  );
}
