export function placeWorkloadTooltip(chartWidth: number, barLeft: number, barWidth: number) {
  const padding = 8
  const gap = 12
  const preferredWidth = 190
  const minimumWidth = 96
  const right = barLeft + barWidth + gap
  const rightSpace = chartWidth - padding - right
  const leftSpace = barLeft - gap - padding

  if (rightSpace >= preferredWidth) return { side: 'right', left: right, width: preferredWidth } as const
  if (leftSpace >= preferredWidth) return { side: 'left', left: barLeft - gap - preferredWidth, width: preferredWidth } as const
  if (Math.max(rightSpace, leftSpace) >= minimumWidth) {
    return rightSpace >= leftSpace
      ? { side: 'right', left: right, width: rightSpace } as const
      : { side: 'left', left: padding, width: leftSpace } as const
  }

  // Keep details outside the plot when neither side has room for readable text.
  return { side: 'below', left: 0, width: Math.max(0, Math.min(preferredWidth, chartWidth - padding * 2)) } as const
}
