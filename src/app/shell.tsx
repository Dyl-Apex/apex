import { Activity, Bell, ChartNoAxesCombined, ChevronDown, Grid2X2, House, Plus, Settings, Square, Workflow } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import apexLogo from '@/assets/apex-logo.svg'

export function Shell({ warning }: { warning: string }) {
  const { pathname } = useLocation()
  return (
    <div className="shell">
      <a href="#main" className="skip-link" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main')?.focus()
      }}>Skip to content</a>
      <aside className="sidebar">
        <Link to="/" className="brand" aria-label="Apex Command Centre home">
          <img className="brand-mark" src={apexLogo} alt="" aria-hidden="true" />
          <strong>APEX</strong>
          <span>PLATFORM</span>
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/" end><House size={19} aria-hidden="true" />Overview</NavLink>
          <NavLink to="/applications" className={['/shop', '/rail', '/otr', '/ai'].some((path) => pathname.startsWith(path)) ? 'section-active' : undefined}><Grid2X2 size={19} aria-hidden="true" />Applications</NavLink>
          <NavLink to="/activity"><Activity size={19} aria-hidden="true" />Activity</NavLink>
          <NavLink to="/otr"><Workflow size={19} aria-hidden="true" />Operations</NavLink>
          <NavLink to="/incoming"><ChartNoAxesCombined size={19} aria-hidden="true" />Reports</NavLink>
          <NavLink to="/settings"><Settings size={19} aria-hidden="true" />Settings</NavLink>
        </nav>
        <div className="saved-dashboards"><div>MY DASHBOARDS <Link to="/applications" aria-label="Explore dashboard applications"><Plus size={14} /></Link></div><Link className={pathname === '/' ? 'selected' : ''} to="/"><i />Operations (Default)</Link><Link to="/rail"><Square />Rail Ops</Link><Link to="/otr"><Square />OTR Ops</Link><Link to="/shop"><Square />Shop Ops</Link><Link to="/activity"><Square />Executive</Link></div>
        <p className="sidebar-footer">KEEP<br />EQUIPMENT<br />MOVING</p>
      </aside>
      <main className="main" id="main" tabIndex={-1}>
        <div className="account-bar">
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
    </div>
  )
}
