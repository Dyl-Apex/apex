import { Activity, Bell, CalendarDays, ChartNoAxesCombined, ChevronDown, Grid2X2, House, Menu, MoreHorizontal, Plus, Search, Settings, Sparkles, Square, TrainFront, Truck, Workflow, Wrench } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DropdownMenu } from 'radix-ui'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import apexLogo from '@/assets/apex-logo.svg'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

const navigation = [
  { path: '/', label: 'Overview', icon: House },
  { path: '/applications', label: 'Applications', icon: Grid2X2 },
  { path: '/activity', label: 'Activity', icon: Activity },
  { path: '/otr', label: 'Operations', icon: Workflow },
  { path: '/incoming', label: 'Reports', icon: ChartNoAxesCombined },
  { path: '/settings', label: 'Settings', icon: Settings },
]

const applications = [
  { path: '/shop', label: 'Shop', icon: Wrench },
  { path: '/rail', label: 'Rail', icon: TrainFront },
  { path: '/otr', label: 'OTR', icon: Truck },
  { path: '/ai', label: 'AI', icon: Sparkles },
]

export function Shell({ warning }: { warning: string }) {
  const { pathname } = useLocation()
  const [navigationOpen, setNavigationOpen] = useState(false)
  const navigationOpener = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    const compact = window.matchMedia('(max-width: 1100px)')
    const closeOnDesktop = () => { if (!compact.matches) setNavigationOpen(false) }
    compact.addEventListener('change', closeOnDesktop)
    return () => compact.removeEventListener('change', closeOnDesktop)
  }, [])
  return (
    <div className="shell">
      <header className="tablet-topbar">
        <Sheet open={navigationOpen} onOpenChange={setNavigationOpen}>
          <SheetTrigger className="tablet-menu-button" aria-label="Open navigation" onClick={event => { navigationOpener.current = event.currentTarget }}><Menu aria-hidden="true" /></SheetTrigger>
          <SheetContent onCloseAutoFocus={event => { event.preventDefault(); if (navigationOpener.current?.getClientRects().length) navigationOpener.current.focus(); else document.getElementById('main')?.focus() }}>
            <div className="sheet-brand"><img src={apexLogo} alt="" /><div><span>APEX</span><SheetTitle>Command Centre</SheetTitle></div></div>
            <SheetDescription className="sr-only">Navigate your operations workspace and Apex applications.</SheetDescription>
            <div className="sheet-sections">
              <nav className="sheet-navigation" aria-label="Workspace navigation">
                <h3>Workspace</h3>
                {navigation.filter(({ path }) => path !== '/otr' && path !== '/settings').map(({ path, label, icon: Icon }) => <SheetClose asChild key={path}><NavLink to={path} end={path === '/'}><Icon aria-hidden="true" /><span>{label}</span></NavLink></SheetClose>)}
              </nav>
              <nav className="sheet-navigation sheet-applications" aria-label="Apex applications">
                <h3>Applications</h3>
                {applications.map(({ path, label, icon: Icon }) => <SheetClose asChild key={path}><NavLink to={path}><Icon aria-hidden="true" /><span>{label}</span></NavLink></SheetClose>)}
              </nav>
            </div>
            <footer className="sheet-footer">
              <SheetClose asChild><NavLink to="/settings"><Settings aria-hidden="true" /><span>Settings</span></NavLink></SheetClose>
              <div className="sheet-workspace-note"><span className="sheet-workspace-mark">A</span><span>Apex workspace<small>Local demo</small></span></div>
            </footer>
          </SheetContent>
        </Sheet>
        <Link to="/" className="tablet-brand" aria-label="Apex Command Centre home"><img src={apexLogo} alt="" /><span>APEX<small>PLATFORM</small></span></Link>
        <Link to="/applications" className="tablet-explore" aria-label="Explore applications"><Search aria-hidden="true" /></Link>
      </header>
      <a href="#main" className="skip-link" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main')?.focus()
      }}>Skip to content</a>
      <aside className="sidebar">
        <Link to="/" className="desktop-brand" aria-label="Apex Command Centre home">
          <img src={apexLogo} alt="" />
          <span>APEX<small>Command Centre</small></span>
        </Link>
        <nav className="sheet-navigation" aria-label="Main navigation">
          <h3>Workspace</h3>
          {navigation.filter(({ path }) => path !== '/otr' && path !== '/settings').map(({ path, label, icon: Icon }) => <NavLink key={path} to={path} end={path === '/'}><Icon aria-hidden="true" /><span>{label}</span></NavLink>)}
        </nav>
        <nav className="sheet-navigation sheet-applications" aria-label="Desktop Apex applications">
          <h3>Applications</h3>
          {applications.map(({ path, label, icon: Icon }) => <NavLink key={path} to={path}><Icon aria-hidden="true" /><span>{label}</span></NavLink>)}
        </nav>
        <div className="saved-dashboards"><div>My dashboards <Link to="/applications" aria-label="Explore dashboard applications"><Plus size={14} /></Link></div><Link className={pathname === '/' ? 'selected' : ''} to="/"><Square />Operations (Default)</Link><Link to="/rail"><Square />Rail Ops</Link><Link to="/otr"><Square />OTR Ops</Link><Link to="/shop"><Square />Shop Ops</Link><Link to="/activity"><Square />Executive</Link></div>
        <footer className="sheet-footer desktop-sidebar-footer">
          <NavLink to="/settings"><Settings aria-hidden="true" /><span>Settings</span></NavLink>
          <div className="sheet-workspace-note"><span className="sheet-workspace-mark">A</span><span>Apex workspace<small>Local demo</small></span></div>
        </footer>
      </aside>
      <main className="main" id="main" tabIndex={-1}>
        <div className="account-bar">
          {pathname === '/' && <div className="dashboard-period">
            <Select defaultValue="Last 7 days">
              <SelectTrigger className="dashboard-select" aria-label="Reporting period" title="Reporting period: Last 7 days"><span className="date-select-label"><CalendarDays aria-hidden="true" /><SelectValue /></span></SelectTrigger>
              <SelectContent position="popper" align="end"><SelectGroup><SelectItem value="Last 7 days">Last 7 days</SelectItem></SelectGroup></SelectContent>
            </Select>
          </div>}
          <Link className="notification-bell" to="/activity" aria-label="View recent activity"><Bell size={19} /><i /></Link>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger className="account-control" aria-label="Owner profile menu">
              <span className="avatar">NR</span><span className="profile-name">Nick Roberts<small>Owner</small></span><ChevronDown size={16} aria-hidden="true" />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal><DropdownMenu.Content className="floating-panel profile-menu" align="end" sideOffset={10}>
              <DropdownMenu.Label>Nick · Demo owner</DropdownMenu.Label>
              <p>Fictional profile · Local prototype</p>
              <DropdownMenu.Item asChild><Link to="/settings">Workspace settings</Link></DropdownMenu.Item>
            </DropdownMenu.Content></DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
        <div className="content">
          {warning && <p className="warning" role="status">{warning}</p>}
          <Outlet />
        </div>
      </main>
      <nav className="phone-navigation" aria-label="Phone navigation">
        <NavLink to="/" end><House aria-hidden="true" /><span>Overview</span></NavLink>
        <NavLink to="/applications" className={['/shop', '/rail', '/otr', '/ai'].some(path => pathname.startsWith(path)) ? 'section-active' : undefined}><Grid2X2 aria-hidden="true" /><span>Apps</span></NavLink>
        <NavLink to="/activity"><Activity aria-hidden="true" /><span>Activity</span></NavLink>
        <button aria-label="More navigation" aria-haspopup="dialog" aria-expanded={navigationOpen} onClick={event => { navigationOpener.current = event.currentTarget; setNavigationOpen(true) }}><MoreHorizontal aria-hidden="true" /><span>More</span></button>
      </nav>
    </div>
  )
}
