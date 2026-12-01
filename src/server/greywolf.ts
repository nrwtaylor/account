/**
 * Greywolf contract intentionally NOT guessed. Supply a real contract before enabling.
 * No endpoint, payload, credential scheme, signing algorithm, or response shape is assumed.
 */
export type GreywolfIssueRequest = { firebaseUid:string; applicationId:string; email?:string; entitlements:string[] };
export type GreywolfIssuer = { issue(input:GreywolfIssueRequest):Promise<{ token:string; expiresAt:number }> };
export const greywolf: GreywolfIssuer = {
  async issue(_input) {
    if (process.env.GREYWOLF_ISSUER_ENABLED !== 'true' || !process.env.GREYWOLF_BASE_URL || !process.env.GREYWOLF_SERVER_CREDENTIAL)
      throw new Error('Greywolf JWT issuance is unavailable: adapter is not configured.');
    throw new Error('Greywolf adapter is intentionally disabled until its documented API contract is supplied.');
  }
};
