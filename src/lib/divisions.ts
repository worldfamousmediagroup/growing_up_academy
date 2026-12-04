export type DivisionRange = { slug: string; min_age: number; max_age: number; is_launched: boolean };

/** Age on 1 July of the current year, from birth year only (we never collect a birth date). */
export function approximateAge(birthYear: number, today = new Date()): number {
  return today.getUTCFullYear() - birthYear;
}

/**
 * Picks the launched division for a child's age. Children younger than the
 * youngest division start there; older children use the oldest launched one.
 */
export function divisionForAge<T extends DivisionRange>(age: number, divisions: T[]): T | undefined {
  const launched = divisions.filter((d) => d.is_launched).sort((a, b) => a.min_age - b.min_age);
  if (launched.length === 0) return undefined;
  const exact = launched.find((d) => age >= d.min_age && age <= d.max_age);
  if (exact) return exact;
  return age < launched[0].min_age ? launched[0] : launched[launched.length - 1];
}

/** Birth years offered when adding a child: ages 6 to 18 this year. */
export function birthYears(today = new Date()): number[] {
  const year = today.getUTCFullYear();
  return Array.from({ length: 13 }, (_, i) => year - 6 - i);
}
