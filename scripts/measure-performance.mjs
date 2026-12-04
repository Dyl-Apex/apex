import { chromium } from '@playwright/test'

// Run against an already-started production preview. Each scenario owns a fresh
// context; fictional volume fixtures never touch an existing browser profile.
const origin = process.env.PERFORMANCE_URL ?? 'http://127.0.0.1:4173'
const target = new URL(origin)
if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)) {
  throw new Error('Performance measurements must use a local preview origin.')
}

function volumeFixture() {
  const incidents = Array.from({ length: 500 }, (_, index) => ({
    id: `OTR-PERF-${index}`, unit: `FICTIONAL-${index}`, location: `Fictional depot ${index % 20}`,
    notes: 'Isolated performance fixture; not customer data.', priority: index % 5 ? 'Standard' : 'Urgent',
    status: index % 3 ? 'Open' : 'Resolved', createdAt: new Date(Date.UTC(2026, 11, 1, 0, index)).toISOString(),
  }))
  const workOrders = incidents.slice(0, 100).map((incident, index) => ({
    id: `WO-PERF-${index}`, incidentId: incident.id, createdAt: incident.createdAt,
    status: index % 3 ? 'Queued' : 'Completed',
  }))
  const events = incidents.map((incident, index) => ({
    id: `EVT-PERF-${index}`, type: 'incident-created', recordId: incident.id,
    createdAt: incident.createdAt, description: `Created fictional performance incident ${incident.unit}.`,
  }))
  events.push(...workOrders.map((order, index) => ({
    id: `EVT-PERF-TRANSFER-${index}`, type: 'shop-transfer', recordId: order.incidentId,
    createdAt: order.createdAt, description: `Transferred fictional performance order ${order.id}.`,
  })))
  return { version: 2, incidents, workOrders, events }
}

const browser = await chromium.launch({ headless: true })
// Initial measured baseline (2026-12-05, this workstation): desktop/compact JS
// 244790/154719 encoded bytes; total transfers 405002/291543 bytes. Allow about
// 20% growth before review. Timing is advisory because this is unthrottled lab data.
const budgets = {
  desktop: { jsEncodedBodyBytes: 300000, resourceTransferBytes: 500000 },
  compact: { jsEncodedBodyBytes: 190000, resourceTransferBytes: 360000 },
  advisoryLcpMs: 1500,
  advisoryQueueLoadMs: 1500,
}
const results = []
try {
  for (const scenario of [
    { name: 'fresh-desktop', viewport: { width: 1280, height: 900 } },
    { name: 'fresh-phone', viewport: { width: 390, height: 844 } },
    { name: 'volume-desktop', viewport: { width: 1280, height: 900 }, volume: true },
    { name: 'volume-phone', viewport: { width: 390, height: 844 }, volume: true },
  ]) {
    const context = await browser.newContext({ viewport: scenario.viewport })
    await context.addInitScript(({ fixture }) => {
      if (fixture) localStorage.setItem('apex-command-centre:v1', JSON.stringify(fixture))
      window.__performanceLcp = null
      if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')) {
        new PerformanceObserver(list => {
          window.__performanceLcp = list.getEntries().at(-1)?.startTime ?? null
        }).observe({ type: 'largest-contentful-paint', buffered: true })
      }
    }, { fixture: scenario.volume ? volumeFixture() : null })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto(origin, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: /Good morning, Nick|Command Centre/ }).first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1200)
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0]
      const resources = performance.getEntriesByType('resource')
      const js = resources.filter(entry => new URL(entry.name).pathname.endsWith('.js'))
      return {
        navigationDurationMs: Math.round(navigation.duration),
        lcpMs: window.__performanceLcp === null ? null : Math.round(window.__performanceLcp),
        resourceTransferBytes: resources.reduce((total, entry) => total + entry.transferSize, navigation.transferSize),
        encodedBodyBytes: resources.reduce((total, entry) => total + entry.encodedBodySize, navigation.encodedBodySize),
        jsEncodedBodyBytes: js.reduce((total, entry) => total + entry.encodedBodySize, 0),
        js: js.map(entry => ({ file: new URL(entry.name).pathname, encodedBodyBytes: entry.encodedBodySize })),
        pageOverflow: document.documentElement.scrollWidth > innerWidth,
        localRecordCount: localStorage.getItem('apex-command-centre:v1') ? JSON.parse(localStorage.getItem('apex-command-centre:v1')).incidents.length : null,
      }
    })
    if (scenario.viewport.width <= 1100) {
      await page.getByRole('button', { name: 'Workload by Application', exact: true }).click()
      await page.getByRole('button', { name: 'Operations at a Glance', exact: true }).click()
    }
    metrics.chartBoxes = await page.locator('.workload-chart-frame, .fleet-status-ring').evaluateAll(elements => elements.map(element => {
      const rect = element.getBoundingClientRect()
      return { className: element.className, width: Math.round(rect.width), height: Math.round(rect.height), outsideViewport: rect.left < 0 || rect.right > innerWidth }
    }))
    metrics.expandedPageOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    if (scenario.volume) {
      const started = performance.now()
      await page.goto(`${origin}/#/otr`, { waitUntil: 'networkidle' })
      await page.getByRole('status').filter({ hasText: '500 matching incidents' }).waitFor()
      metrics.queueLoadMs = Math.round(performance.now() - started)
      metrics.queuePageOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    }
    if (scenario.name === 'fresh-phone') {
      metrics.sparklineAbsentCompact = !metrics.js.some(entry => /kpi-sparkline-chart/.test(entry.file))
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.locator('.kpi-sparkline svg').first().waitFor()
      metrics.sparklinePresentAfterDesktopResize = await page.evaluate(() => performance.getEntriesByType('resource').some(entry => /kpi-sparkline-chart/.test(entry.name)))
    }
        const budget = scenario.viewport.width > 1100 ? budgets.desktop : budgets.compact
    const budgetChecks = {
      jsWithinBudget: metrics.jsEncodedBodyBytes <= budget.jsEncodedBodyBytes,
      transfersWithinBudget: metrics.resourceTransferBytes <= budget.resourceTransferBytes,
      advisoryLcpWithinBudget: metrics.lcpMs === null ? null : metrics.lcpMs <= budgets.advisoryLcpMs,
      advisoryQueueWithinBudget: metrics.queueLoadMs === undefined ? null : metrics.queueLoadMs <= budgets.advisoryQueueLoadMs,
    }
    results.push({ scenario: scenario.name, viewport: scenario.viewport, metrics, budgetChecks, consoleErrors: errors })
    await context.close()
  }
  const summary = { browser: `Chromium ${browser.version()}`, origin, budgets, methodology: 'One cold context per scenario; local production preview; no CPU/network throttle; resource timing encoded body and transfer sizes; buffered LCP is a lab observation, not field Core Web Vitals. Volume fixture has 500 incidents, 100 orders and 600 events.', results }
  console.log(JSON.stringify(summary, null, 2))
  if (results.some(result => !result.budgetChecks.jsWithinBudget || !result.budgetChecks.transfersWithinBudget || result.metrics.pageOverflow || result.metrics.expandedPageOverflow || result.metrics.queuePageOverflow || result.consoleErrors.length || result.metrics.chartBoxes.some(chart => chart.outsideViewport))) process.exitCode = 1
  const phone = results.find(result => result.scenario === 'fresh-phone')
  if (!phone.metrics.sparklineAbsentCompact || !phone.metrics.sparklinePresentAfterDesktopResize) process.exitCode = 1
} finally {
  await browser.close()
}