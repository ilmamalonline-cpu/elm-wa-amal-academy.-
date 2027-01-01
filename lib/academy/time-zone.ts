export const DEFAULT_TIME_ZONE = 'Africa/Cairo'

// The zone of the device the teacher accepts the invitation on. The database
// validates it against its own list, so an unknown name is rejected there.
export function deviceTimeZone(read: () => string | undefined = () => Intl.DateTimeFormat().resolvedOptions().timeZone): string {
  try {
    return read() || DEFAULT_TIME_ZONE
  } catch {
    return DEFAULT_TIME_ZONE
  }
}
