import { describe, it, expect } from 'vitest'
import { toggleSort } from '@/shared/domain/sorting'

describe('toggleSort', () => {
  it('flips the direction of the sorted column', () => {
    expect(toggleSort({ sort: 'title', dir: 'asc' }, 'title')).toEqual({ sort: 'title', dir: 'desc' })
    expect(toggleSort({ sort: 'title', dir: 'desc' }, 'title')).toEqual({ sort: 'title', dir: 'asc' })
  })

  it('starts ascending on another column', () => {
    expect(toggleSort<'title' | 'composer'>({ sort: 'title', dir: 'desc' }, 'composer')).toEqual({
      sort: 'composer',
      dir: 'asc',
    })
  })
})
