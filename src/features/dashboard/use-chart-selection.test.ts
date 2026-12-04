import { describe, expect, it } from 'vitest'
import { activeChartItem, chartSelectionReducer, emptyChartSelection } from './use-chart-selection'

describe('responsive chart interaction', () => {
  it('opens a transient desktop mouse preview and closes it on leave', () => {
    const state = chartSelectionReducer(emptyChartSelection, { type: 'enter', index: 2, pointerType: 'mouse', desktopHover: true })
    expect(activeChartItem(state)).toBe(2)
    expect(state.selected).toBeNull()
    expect(activeChartItem(chartSelectionReducer(state, { type: 'leave', index: 2, pointerType: 'mouse', desktopHover: true }))).toBeNull()
  })

  it('ignores hover in compact layouts, including a mouse connected to a tablet', () => {
    for (const pointerType of ['mouse', 'touch', 'pen']) {
      expect(chartSelectionReducer(emptyChartSelection, { type: 'enter', index: 1, pointerType, desktopHover: false })).toBe(emptyChartSelection)
    }
    expect(chartSelectionReducer(emptyChartSelection, { type: 'focus', index: 1, visible: true, desktopHover: false })).toBe(emptyChartSelection)
  })

  it('does not treat touch or pen contact as desktop mouse hover', () => {
    for (const pointerType of ['touch', 'pen']) {
      expect(chartSelectionReducer(emptyChartSelection, { type: 'enter', index: 1, pointerType, desktopHover: true })).toBe(emptyChartSelection)
    }
    expect(chartSelectionReducer(emptyChartSelection, { type: 'focus', index: 1, visible: false, desktopHover: true })).toBe(emptyChartSelection)
  })

  it('keeps a compact tap selected after movement and blur, until explicit dismissal', () => {
    let state = chartSelectionReducer(emptyChartSelection, { type: 'activate', index: 3, persistent: true })
    state = chartSelectionReducer(state, { type: 'leave', index: 3, pointerType: 'mouse', desktopHover: false })
    state = chartSelectionReducer(state, { type: 'blur', index: 3 })
    expect(activeChartItem(state)).toBe(3)
    expect(state.selected).toBe(3)
    expect(chartSelectionReducer(state, { type: 'clear' })).toEqual(emptyChartSelection)
  })

  it('restores the keyboard preview when mouse hover leaves another item', () => {
    let state = chartSelectionReducer(emptyChartSelection, { type: 'focus', index: 1, visible: true, desktopHover: true })
    state = chartSelectionReducer(state, { type: 'enter', index: 4, pointerType: 'mouse', desktopHover: true })
    expect(activeChartItem(state)).toBe(4)
    state = chartSelectionReducer(state, { type: 'leave', index: 4, pointerType: 'mouse', desktopHover: true })
    expect(activeChartItem(state)).toBe(1)
    expect(activeChartItem(chartSelectionReducer(state, { type: 'blur', index: 1 }))).toBeNull()
  })

  it('lets deliberate keyboard focus replace a stationary mouse preview', () => {
    let state = chartSelectionReducer(emptyChartSelection, { type: 'enter', index: 4, pointerType: 'mouse', desktopHover: true })
    state = chartSelectionReducer(state, { type: 'focus', index: 1, visible: true, desktopHover: true })
    expect(activeChartItem(state)).toBe(1)
    state = chartSelectionReducer(state, { type: 'leave', index: 4, pointerType: 'mouse', desktopHover: true })
    expect(activeChartItem(state)).toBe(1)
  })

  it('retains a hybrid-device touch selection over incidental mouse movement and clears all previews on dismissal', () => {
    let state = chartSelectionReducer(emptyChartSelection, { type: 'activate', index: 2, persistent: true })
    state = chartSelectionReducer(state, { type: 'enter', index: 4, pointerType: 'mouse', desktopHover: true })
    expect(activeChartItem(state)).toBe(2)
    state = chartSelectionReducer(state, { type: 'activate', index: 1, persistent: false })
    expect(activeChartItem(state)).toBe(1)
    expect(state.selected).toBeNull()
    expect(chartSelectionReducer(state, { type: 'clear' })).toEqual(emptyChartSelection)
  })
})
