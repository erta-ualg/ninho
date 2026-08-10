import { useState } from 'react'
import './App.css'
import HomePage from './pages/HomePage'
import CommitsPage from './pages/CommitsPage'
import TestRunsPage from './pages/TestRunsPage'
import TimelinePage from './pages/TimelinePage'
import AboutPage from './pages/AboutPage'
import Sidebar from './components/Sidebar'

function pageToCrumbs(page: string): { label: string; navigate?: string }[] {
  switch (page) {
    case 'home': return [{ label: 'Home' }]
    case 'commits': return [{ label: 'Home', navigate: 'home' }, { label: 'Commits' }]
    case 'test-runs': return [{ label: 'Home', navigate: 'home' }, { label: 'Test Runs' }]
    case 'timeline': return [{ label: 'Home', navigate: 'home' }, { label: 'Timeline' }]
    case 'about': return [{ label: 'Home', navigate: 'home' }, { label: 'About' }]
    case 'config-theoretical': return [{ label: 'Home', navigate: 'home' }, { label: 'Configs' }, { label: 'Theoretical' }]
    case 'config-real': return [{ label: 'Home', navigate: 'home' }, { label: 'Configs' }, { label: 'Real' }]
    case 'parts-active': return [{ label: 'Home', navigate: 'home' }, { label: 'Parts' }, { label: 'Active' }]
    case 'parts-pending': return [{ label: 'Home', navigate: 'home' }, { label: 'Parts' }, { label: 'Pending Review' }]
    case 'parts-retired': return [{ label: 'Home', navigate: 'home' }, { label: 'Parts' }, { label: 'Retired' }]
    default: return [{ label: 'Home' }]
  }
}

function Breadcrumbs({ page, onNavigate }: { page: string; onNavigate: (p: string) => void }) {
  const crumbs = pageToCrumbs(page)

  return (
    <div className="breadcrumbs text-sm px-8 pt-6 pb-2">
      <ul>
        {crumbs.map((crumb, i) => (
          <li key={i}>
            {crumb.navigate ? (
              <button className="link link-hover" onClick={() => onNavigate(crumb.navigate!)}>
                {crumb.label}
              </button>
            ) : (
              crumb.label
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function App() {
  const [page, setPage] = useState('home')

  return (
    <div className="drawer lg:drawer-open bg-base-100 text-base-content">
      <input id="sidebar-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content flex flex-col">
        <Breadcrumbs page={page} onNavigate={setPage} />
        <main key={page} className="flex-1 px-8 pb-8 text-left animate-fade-in">
          {page === 'home' && <HomePage />}
          {page === 'commits' && <CommitsPage />}
          {page === 'test-runs' && <TestRunsPage />}
          {page === 'timeline' && <TimelinePage />}
          {page === 'about' && <AboutPage />}
        </main>
      </div>

      <Sidebar page={page} onNavigate={setPage} />
    </div>
  )
}

export default App
