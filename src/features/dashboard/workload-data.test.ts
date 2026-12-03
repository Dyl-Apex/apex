import { describe, expect, it } from 'vitest'
import { sampleWorkload, summarizeWorkload } from './workload-data'

describe('workload chart summaries', () => {
  it('derives daily totals, legend shares and an axis covering every stack', () => {
    const summary = summarizeWorkload(sampleWorkload, [true, true, true, true])
    expect(summary.totals).toEqual([110, 145, 177, 140, 118, 194, 165])
    expect(summary.shares).toEqual([36.5, 26.4, 26.9, 10.2])
    expect(summary.ceiling).toBe(200)
  })
  it('recalculates stacks and axis when series are hidden', () => {
    const summary = summarizeWorkload(sampleWorkload, [true, false, false, false])
    expect(summary.totals).toEqual([41, 53, 65, 48, 43, 74, 59])
    expect(summary.ceiling).toBe(80)
  })
  it('handles an empty dataset and all series hidden without invalid geometry', () => {
    expect(summarizeWorkload([], [true, true, true, true])).toEqual({ totals: [], ceiling: 4, shares: [0, 0, 0, 0] })
    const summary = summarizeWorkload(sampleWorkload, [false, false, false, false])
    expect(summary.totals).toEqual([0, 0, 0, 0, 0, 0, 0])
    expect(summary.ceiling).toBe(4)
  })
})
