// Ordering and paging for session lists. A list that is cut off must lose the
// least relevant rows (old history), never the next or latest session.

export type TimedLesson = { id: string; starts_at: string; ends_at: string; status: 'scheduled' | 'cancelled'; outcome: string | null }

const startOf = (lesson: TimedLesson) => new Date(lesson.starts_at).getTime()
const soonestFirst = (a: TimedLesson, b: TimedLesson) => startOf(a) - startOf(b)
const newestFirst = (a: TimedLesson, b: TimedLesson) => startOf(b) - startOf(a)
const hasEnded = (lesson: TimedLesson, now: number) => new Date(lesson.ends_at).getTime() <= now

export function uniqueById<T extends { id: string }>(rows: T[]): T[] {
  return [...new Map(rows.map((row) => [row.id, row])).values()]
}

export function splitByTime<T extends TimedLesson>(lessons: T[], now: number): { upcoming: T[]; past: T[] } {
  return {
    upcoming: lessons.filter((lesson) => !hasEnded(lesson, now)).sort(soonestFirst),
    past: lessons.filter((lesson) => hasEnded(lesson, now)).sort(newestFirst),
  }
}

// A short overview: half upcoming and half history, with either side taking
// the space the other does not use.
export function pickForOverview<T extends TimedLesson>(lessons: T[], now: number, size: number): T[] {
  const { upcoming, past } = splitByTime(lessons, now)
  const upcomingCount = Math.min(upcoming.length, Math.max(Math.ceil(size / 2), size - past.length))
  return [...upcoming.slice(0, upcomingCount), ...past.slice(0, size - upcomingCount)]
}

// Teacher order: finished sessions still waiting for an outcome, then what is
// coming, then what is already recorded.
export function orderForTeacher<T extends TimedLesson>(lessons: T[], now: number): T[] {
  const { upcoming, past } = splitByTime(lessons, now)
  const waiting = (lesson: T) => lesson.status === 'scheduled' && !lesson.outcome
  return [...past.filter(waiting), ...upcoming, ...past.filter((lesson) => !waiting(lesson))]
}

// academy_guardian_session_summaries returns 51 rows from the offset, oldest
// first; the 51st only says that another page exists.
export const SUMMARY_PAGE_SIZE = 50

export async function collectSummaryPages<T>(
  fetchPage: (offset: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  maxPages = 40,
): Promise<{ data: T[]; error: unknown }> {
  const rows: T[] = []
  for (let page = 0; page < maxPages; page += 1) {
    const { data, error } = await fetchPage(page * SUMMARY_PAGE_SIZE)
    if (error) return { data: rows, error }
    rows.push(...(data ?? []).slice(0, SUMMARY_PAGE_SIZE))
    if ((data?.length ?? 0) <= SUMMARY_PAGE_SIZE) break
  }
  return { data: rows, error: null }
}
