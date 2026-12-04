import { useLayoutEffect, useReducer, useRef, useSyncExternalStore, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'

const desktopHoverQuery = '(min-width: 1101px) and (hover: hover) and (pointer: fine)'
function subscribeHover(callback: () => void) {
  const media = window.matchMedia(desktopHoverQuery)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
const hoverSnapshot = () => window.matchMedia(desktopHoverQuery).matches
const serverSnapshot = () => false

type ChartSelection = { hovered: number | null; focused: number | null; selected: number | null }
type ChartAction =
  | { type: 'enter' | 'leave'; index: number; pointerType: string; desktopHover: boolean }
  | { type: 'focus'; index: number; visible: boolean; desktopHover: boolean }
  | { type: 'blur'; index: number }
  | { type: 'activate'; index: number; persistent: boolean }
  | { type: 'clear' }
export const emptyChartSelection: ChartSelection = { hovered: null, focused: null, selected: null }
export function chartSelectionReducer(state: ChartSelection, action: ChartAction): ChartSelection {
  switch (action.type) {
    case 'enter':
      return action.desktopHover && action.pointerType === 'mouse' && state.selected === null ? { ...state, hovered: action.index } : state
    case 'leave':
      return action.desktopHover && action.pointerType === 'mouse' && state.hovered === action.index ? { ...state, hovered: null } : state
    case 'focus':
      return action.desktopHover && action.visible && state.selected === null ? { ...state, hovered: null, focused: action.index } : state
    case 'blur':
      return state.focused === action.index ? { ...state, focused: null } : state
    case 'activate':
      return { ...emptyChartSelection, [action.persistent ? 'selected' : 'focused']: action.index }
    case 'clear':
      return emptyChartSelection
  }
}
export const activeChartItem = (state: ChartSelection) => state.selected ?? state.hovered ?? state.focused

export function useChartSelection(onActivate?: (index: number, persistent: boolean) => void) {
  const desktopHover = useSyncExternalStore(subscribeHover, hoverSnapshot, serverSnapshot)
  const [state, dispatch] = useReducer(chartSelectionReducer, emptyChartSelection)
  const trigger = useRef<HTMLElement | SVGElement | null>(null)
  const restoringFocus = useRef(false)
  useLayoutEffect(() => { dispatch({ type: 'clear' }) }, [desktopHover])
  const remember = (index: number, element: Element, persistent: boolean) => {
    if (element instanceof HTMLElement || element instanceof SVGElement) trigger.current = element
    onActivate?.(index, persistent)
  }
  const update = (action: ChartAction, element?: Element) => {
    const next = chartSelectionReducer(state, action)
    const nextActive = activeChartItem(next)
    if (nextActive !== null && (nextActive !== activeChartItem(state) || next.selected !== state.selected || action.type === 'activate')) {
      const target = 'index' in action && action.index === nextActive ? element : document.activeElement
      if (target) remember(nextActive, target, next.selected !== null)
    }
    dispatch(action)
  }
  return {
    active: activeChartItem(state),
    clear: () => dispatch({ type: 'clear' }),
    close: () => {
      if (activeChartItem(state) === null) return
      dispatch({ type: 'clear' })
      // Restoring focus after dismissal must not reopen a keyboard preview.
      restoringFocus.current = true
      try { if (trigger.current?.isConnected) trigger.current.focus({ preventScroll: true }) }
      finally { restoringFocus.current = false }
    },
    itemProps: (index: number, nativeButton = false) => ({
      role: nativeButton ? undefined : 'button',
      tabIndex: nativeButton ? undefined : 0,
      'aria-pressed': state.selected === index,
      // Read current media at event time when resize and pointer events arrive together.
      onPointerEnter: (event: PointerEvent<Element>) => update({ type: 'enter', index, pointerType: event.pointerType, desktopHover: hoverSnapshot() }, event.currentTarget),
      onPointerLeave: (event: PointerEvent<Element>) => update({ type: 'leave', index, pointerType: event.pointerType, desktopHover: hoverSnapshot() }, event.currentTarget),
      onFocus: (event: FocusEvent<Element>) => {
        if (restoringFocus.current) return
        const visible = event.currentTarget.matches(':focus-visible')
        update({ type: 'focus', index, visible, desktopHover: hoverSnapshot() }, event.currentTarget)
      },
      onBlur: () => dispatch({ type: 'blur', index }),
      onClick: (event: MouseEvent<Element>) => {
        const pointerType = 'pointerType' in event.nativeEvent ? event.nativeEvent.pointerType : ''
        const touch = pointerType === 'touch' || pointerType === 'pen'
        const hover = hoverSnapshot()
        if (hover && event.detail !== 0 && !touch) return
        update({ type: 'activate', index, persistent: !hover || touch }, event.currentTarget)
      },
      onKeyDown: (event: KeyboardEvent<Element>) => {
        // Native buttons generate their own Enter/Space click.
        if (!nativeButton && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          if (!event.repeat) update({ type: 'activate', index, persistent: !hoverSnapshot() }, event.currentTarget)
        }
      },
    }),
  }
}
