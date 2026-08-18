import { useEffect, useState } from 'react'
import './App.css'
import HomePage from './pages/home/HomePage'
import CommitsPage from './pages/commits/CommitsPage'
import TestRunsPage from './pages/test-runs/TestRunsPage'
import TimelinePage from './pages/timeline/TimelinePage'
import AboutPage from './pages/about/AboutPage'
import ChassisAeroPage from './pages/departments/ChassisAeroPage'
import PowTelecPage from './pages/departments/PowTelecPage'
import SoftwarePage from './pages/departments/SoftwarePage'
import DynamicsPage from './pages/departments/DynamicsPage'
import ConfigPage from './pages/configs/ConfigPage'
import PartsPage from './pages/parts/PartsPage'
import HistoryPage from './pages/history/HistoryPage'
import CarPage from './pages/car/CarPage'
import Sidebar from './components/Sidebar'

const PAGE_STORAGE_KEY = 'meganinho.activePage'

function isValidPage(page: string) {
  return [
    'home',
    'car',
    'commits',
    'test-runs',
    'timeline',
    'about',
    'deps-cha6aero',
    'deps-powtelec',
    'deps-software',
    'deps-dynamics',
    'config-theoretical',
    'config-real',
    'parts-active',
    'parts-pending',
    'parts-retired',
    'history',
  ].includes(page)
}

function pageToCrumbs(page: string): { label: string; navigate?: string }[] {
  switch (page) {
    case 'home': return [{ label: 'Home' }]
    case 'car': return [{ label: 'Home', navigate: 'home' }, { label: 'Car' }]
    case 'commits': return [{ label: 'Home', navigate: 'home' }, { label: 'Commits' }]
    case 'test-runs': return [{ label: 'Home', navigate: 'home' }, { label: 'Test Runs' }]
    case 'timeline': return [{ label: 'Home', navigate: 'home' }, { label: 'Timeline' }]
    case 'about': return [{ label: 'Home', navigate: 'home' }, { label: 'About' }]
    case 'deps-cha6aero': return [{ label: 'Home', navigate: 'home' }, { label: 'Departments' }, { label: 'Chassis/Aero' }]
    case 'deps-powtelec': return [{ label: 'Home', navigate: 'home' }, { label: 'Departments' }, { label: 'PowT/Elec' }]
    case 'deps-software': return [{ label: 'Home', navigate: 'home' }, { label: 'Departments' }, { label: 'Software' }]
    case 'deps-dynamics': return [{ label: 'Home', navigate: 'home' }, { label: 'Departments' }, { label: 'Dynamics' }]
    case 'config-theoretical': return [{ label: 'Home', navigate: 'home' }, { label: 'Configs' }, { label: 'Theoretical' }]
    case 'config-real': return [{ label: 'Home', navigate: 'home' }, { label: 'Configs' }, { label: 'Real' }]
    case 'parts-active': return [{ label: 'Home', navigate: 'home' }, { label: 'Parts' }, { label: 'Active' }]
    case 'parts-pending': return [{ label: 'Home', navigate: 'home' }, { label: 'Parts' }, { label: 'Pending Review' }]
    case 'parts-retired': return [{ label: 'Home', navigate: 'home' }, { label: 'Parts' }, { label: 'Retired' }]
    case 'history': return [{ label: 'Home', navigate: 'home' }, { label: 'History' }]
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
  const [page, setPage] = useState(() => {
    const savedPage = window.localStorage.getItem(PAGE_STORAGE_KEY)
    return savedPage && isValidPage(savedPage) ? savedPage : 'home'
  })

  useEffect(() => {
    window.localStorage.setItem(PAGE_STORAGE_KEY, page)
  }, [page])

  return (
    <div className="drawer lg:drawer-open bg-base-100 text-base-content">
      <input id="sidebar-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content flex flex-col">
        <Breadcrumbs page={page} onNavigate={setPage} />
        <main key={page} className="flex-1 px-8 pb-8 text-left animate-fade-in">
          {page === 'home' && <HomePage />}
          {page === 'car' && <CarPage />}
          {page === 'commits' && <CommitsPage />}
          {page === 'test-runs' && <TestRunsPage />}
          {page === 'timeline' && <TimelinePage />}
          {page === 'about' && <AboutPage />}
          {page === 'deps-cha6aero' && <ChassisAeroPage />}
          {page === 'deps-powtelec' && <PowTelecPage />}
          {page === 'deps-software' && <SoftwarePage />}
          {page === 'deps-dynamics' && <DynamicsPage />}
          {page.startsWith('config-') && <ConfigPage page={page} />}
          {page.startsWith('parts-') && <PartsPage page={page} />}
          {page === 'history' && <HistoryPage />}
        </main>
      </div>

      <Sidebar page={page} onNavigate={setPage} />
    </div>
  )
}

export default App
