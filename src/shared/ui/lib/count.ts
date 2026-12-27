/** "1 chant", "3 chants". French uses the singular for zero too. */
export function count(n: number, singular: string, plural = `${singular}s`) {
  return `${n} ${n > 1 ? plural : singular}`
}
