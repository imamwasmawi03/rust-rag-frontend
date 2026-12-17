import { useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

export default function AppLayout() {
  const { pathname } = useLocation()
  const isChat = pathname === '/chat' || pathname.startsWith('/chat/')

  // Catat halaman tempat sidebar terakhir diubah manual, sehingga state dapat
  // direset otomatis saat berpindah halaman tanpa effect.
  const [sidebarCollapsedOnPath, setSidebarCollapsedOnPath] = useState<
    string | null
  >(null)
  const [sidebarCollapsedChoice, setSidebarCollapsedChoice] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileOpenOnPath, setMobileOpenOnPath] = useState(pathname)

  // Preferensi manual hanya berlaku di halaman tempat sidebar diubah; saat
  // berpindah halaman tiap route kembali ke default-nya sendiri.
  const hasPageSidebarChoice = sidebarCollapsedOnPath === pathname
  const sidebarCollapsed = hasPageSidebarChoice
    ? sidebarCollapsedChoice
    : isChat
  const mobileSidebarOpen =
    mobileOpen && mobileOpenOnPath === pathname && !sidebarCollapsed

  const toggleSidebar = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setSidebarCollapsedOnPath(pathname)
      setSidebarCollapsedChoice(!sidebarCollapsed)
      if (mobileOpen) setMobileOpen(false)
    } else {
      setMobileOpenOnPath(pathname)
      setMobileOpen(!mobileSidebarOpen)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        open={mobileSidebarOpen || !sidebarCollapsed}
        collapsed={sidebarCollapsed}
        onClose={() => setMobileOpen(false)}
      />
      <div
        className={
          sidebarCollapsed
            ? 'flex min-h-screen flex-col transition-[padding] duration-200 lg:pl-0'
            : 'flex min-h-screen flex-col transition-[padding] duration-200 lg:pl-64'
        }
      >
        <Header
          onMenuClick={toggleSidebar}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
