function Sidebar({ page, onNavigate }: { page: string; onNavigate: (p: string) => void }) {
  return (
    <div className="drawer-side">
      <label htmlFor="sidebar-drawer" aria-label="close sidebar" className="drawer-overlay" />
      <div className="flex min-h-full flex-col bg-base-100 w-52 border-r border-base-300">
        <div className="flex items-center gap-2 px-4 pt-6 pb-4">
          <div className="size-2 rounded-full bg-base-content" />
          <span className="font-bold tracking-wide text-base-content">ERTA</span>
        </div>
        <div className="mx-3 h-px bg-base-300" />
        <ul className="menu w-full grow px-2 pt-2">
          <li className={'rounded-box ' + (page === 'home' ? 'menu-active' : '')}>
            <button className="transition-all duration-200" onClick={() => onNavigate('home')}>
              <HomeIcon /> Home
            </button>
          </li>

          <li className={'rounded-box ' + (page === 'car' ? 'menu-active' : '')}>
            <button className="transition-all duration-200" onClick={() => onNavigate('car')}>
              <CarIcon /> Car
            </button>
          </li>

          <li className="rounded-box">
            <details open={page.startsWith('deps-')}>
              <summary className="transition-all duration-200">
                <BoxIcon /> Departments
              </summary>
              <ul>
                <li className={'rounded-box ' + (page === 'deps-cha6aero' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('deps-cha6aero')}>Chassis/Aero</button>
                </li>
                <li className={'rounded-box ' + (page === 'deps-powtelec' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('deps-powtelec')}>PowT/Elec</button>
                </li>
                <li className={'rounded-box ' + (page === 'deps-software' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('deps-software')}>Software</button>
                </li>
                <li className={'rounded-box ' + (page === 'deps-dynamics' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('deps-dynamics')}>Dynamics</button>
                </li>
              </ul>
            </details>
          </li>

          <li className={'rounded-box ' + (page === 'commits' ? 'menu-active' : '')}>
            <button className="transition-all duration-200" onClick={() => onNavigate('commits')}>
              <CommitIcon /> Commits
            </button>
          </li>

          <li className={'rounded-box ' + (page === 'test-runs' ? 'menu-active' : '')}>
            <button className="transition-all duration-200" onClick={() => onNavigate('test-runs')}>
              <TestRunIcon /> Test Runs
            </button>
          </li>

          <li className={'rounded-box ' + (page === 'timeline' ? 'menu-active' : '')}>
            <button className="transition-all duration-200" onClick={() => onNavigate('timeline')}>
              <TimelineIcon /> Timeline
            </button>
          </li>

          <li className="rounded-box">
            <details open={page.startsWith('config-')}>
              <summary className="transition-all duration-200">
                <CarIcon /> Configs
              </summary>
              <ul>
                <li className={'rounded-box ' + (page === 'config-theoretical' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('config-theoretical')}>Theoretical</button>
                </li>
                <li className={'rounded-box ' + (page === 'config-real' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('config-real')}>Real</button>
                </li>
              </ul>
            </details>
          </li>

          <li className="rounded-box">
            <details open={page.startsWith('parts-')}>
              <summary className="transition-all duration-200">
                <BoxIcon /> Parts
              </summary>
              <ul>
                <li className={'rounded-box ' + (page === 'parts-active' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('parts-active')}>Active</button>
                </li>
                <li className={'rounded-box ' + (page === 'parts-pending' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('parts-pending')}>Pending Review</button>
                </li>
                <li className={'rounded-box ' + (page === 'parts-retired' ? 'menu-active' : '')}>
                  <button className="transition-all duration-200" onClick={() => onNavigate('parts-retired')}>Retired</button>
                </li>
              </ul>
            </details>
          </li>

          <li className={'rounded-box ' + (page === 'history' ? 'menu-active' : '')}>
            <button className="transition-all duration-200" onClick={() => onNavigate('history')}>
              <ClockIcon /> History
            </button>
          </li>

          <li className={'rounded-box ' + (page === 'about' ? 'menu-active' : '')}>
            <button className="transition-all duration-200" onClick={() => onNavigate('about')}>
              <InfoIcon /> About
            </button>
          </li>
        </ul>
      </div>
    </div>
  )
}

function CommitIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <circle cx="12" cy="12" r="4" />
      <line x1="1.05" y1="12" x2="7" y2="12" />
      <line x1="17" y1="12" x2="22.95" y2="12" />
    </svg>
  )
}

function TestRunIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  )
}

function TimelineIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <line x1="3" y1="12" x2="21" y2="12" />
      <circle cx="7" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="17" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

function HomeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  )
}

function CarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <path d="M5 17h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2z" />
      <circle cx="7" cy="14" r="2" />
      <circle cx="17" cy="14" r="2" />
      <path d="M5 7l2-4h10l2 4" />
    </svg>
  )
}

function BoxIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 2 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

function InfoIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  )
}

export default Sidebar
