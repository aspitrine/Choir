import { asc, desc, sql, type AnyColumn, type SQL } from 'drizzle-orm'
import type { SortDirection } from '@/shared/domain/sorting'

/**
 * Alphabetical order ignoring case and accents ("Éternel" next to "eternel"),
 * whatever the database's collation: Alpine images compare raw bytes.
 */
export function alphabetical(column: AnyColumn, dir: SortDirection = 'asc'): SQL {
  const folded = sql`lower(regexp_replace(normalize(${column}, NFD), '[\\u0300-\\u036f]', '', 'g'))`
  return dir === 'asc' ? asc(folded) : desc(folded)
}
