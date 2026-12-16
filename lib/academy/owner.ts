// Server-only module.
//
// The owner's address decides who becomes an academy administrator. It must
// never be imported by a Client Component: everything a Client Component
// imports is bundled into JavaScript that reaches the browser, and this is a
// personal address that the browser has no reason to know. The server already
// owns that decision in lib/auth/getPortal.ts, where row level security
// re-checks the verified owner identity before the administrator row is
// written.

export const OWNER_EMAIL = 'abdelrahmanbakri113@gmail.com'

export type SignupMode = 'owner_only' | 'open' | 'closed'

export function signupModeAllows(mode: SignupMode, email: string, ownerEmail = OWNER_EMAIL): boolean {
  if (mode === 'open') return true
  if (mode === 'owner_only') return email.trim().toLowerCase() === ownerEmail.trim().toLowerCase()
  return false
}
