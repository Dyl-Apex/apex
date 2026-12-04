import { describe, expect, it } from 'vitest'
import { placeWorkloadTooltip } from './workload-tooltip'

describe('workload tooltip placement', () => {
  it('keeps the ticket clear of every active bar and inside wide plots', () => {
    for (const width of [265, 320, 390, 436, 568, 900]) {
      const slot = (width - 56) / 7
      for (let day = 0; day < 7; day++) {
        const barWidth = slot * .78 * 1.1
        const barLeft = 42 + slot * (day + .5) - barWidth / 2
        const ticket = placeWorkloadTooltip(width, barLeft, barWidth)
        expect(ticket.side).not.toBe('below')
        expect(ticket.left).toBeGreaterThanOrEqual(8)
        expect(ticket.left + ticket.width).toBeLessThanOrEqual(width - 8)
        expect(ticket.left + ticket.width <= barLeft - 12 || ticket.left >= barLeft + barWidth + 12).toBe(true)
      }
    }
  })
  it('switches sides at the plot edges', () => {
    expect(placeWorkloadTooltip(568, 50, 50).side).toBe('right')
    expect(placeWorkloadTooltip(568, 490, 50).side).toBe('left')
  })
  it('uses a compact side ticket on phones and docks only when neither side fits', () => {
    expect(placeWorkloadTooltip(400, 190, 30)).toEqual({ side: 'left', left: 8, width: 170 })
    expect(placeWorkloadTooltip(265, 115, 30)).toEqual({ side: 'right', left: 157, width: 100 })
    expect(placeWorkloadTooltip(160, 65, 30)).toEqual({ side: 'below', left: 0, width: 144 })
  })
})
