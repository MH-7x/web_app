/**
 * Names and contact details shown on the public About and Privacy pages. Google's OAuth verification compares these pages
 * with the consent screen, so APP_NAME must be spelled exactly like the app name set under Google Auth Platform -> Branding.
 */
export const LEGAL_APP_NAME = "UAE Marketing Dashboard"

/** Update this whenever the privacy policy text changes. */
export const PRIVACY_LAST_UPDATED = "December 23, 2026"

/**
 * Who runs the dashboard and how to reach them. Set OPERATOR_NAME and PRIVACY_CONTACT_EMAIL in the environment (Vercel
 * project settings); without them the pages fall back to wording that does not name anyone, which Google may reject.
 */
export function getLegalContact() {
  return {
    operator: process.env.OPERATOR_NAME?.trim() || null,
    email: process.env.PRIVACY_CONTACT_EMAIL?.trim() || null,
  }
}
