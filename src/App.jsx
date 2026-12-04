import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { Home as HomeIcon, PlusCircle, MessageCircle, User, Moon, Sun, TrendingDown, Wrench } from 'lucide-react'
import { AppProvider, useApp } from './hooks/useApp'
import Onboarding from './pages/Onboarding'
import MarketPrices from './pages/MarketPrices'
import ProductDetail from './pages/ProductDetail'
import Workers from './pages/Workers'
import Section from './pages/Section'
import ComingSoon from './pages/ComingSoon'
import Home from './pages/Home'
import ListingDetail from './pages/ListingDetail'
import AddListing from './pages/AddListing'
import Chats from './pages/Chats'
import ChatRoom from './pages/ChatRoom'
import Profile from './pages/Profile'

const LOGO = 'logo.png'

const TABS = [
  { to: '/', icon: HomeIcon, label: 'tabHome' },
  { to: '/prices', icon: TrendingDown, label: 'tabPrices' },
  { to: '/workers', icon: Wrench, label: 'tabWorkers' },
  { to: '/chats', icon: MessageCircle, label: 'tabChats' },
  { to: '/add', icon: PlusCircle, label: 'tabAdd', center: true },
  { to: '/profile', icon: User, label: 'tabProfile' },
]

function Header({ showToggle = true }) {
  const { settings, update, t } = useApp()
  return (
    <header className="shrink-0 bg-[rgb(var(--surface)/0.92)] backdrop-blur border-b app-line z-20">
      <div className="max-w-6xl mx-auto w-full px-4 md:px-8 h-14 flex items-center gap-2">
        <img src={LOGO} alt="Fayed+" className="w-8 h-8 shrink-0 rounded-xl" />
        <div className="leading-tight">
          <span className="font-display font-extrabold app-text text-base">{t('appName')}<span className="text-primary">+</span></span>
          <span className="hidden sm:inline app-muted text-[10px] font-bold ms-2">{t('tagline')}</span>
        </div>
        {showToggle && (
          <button
            onClick={() => update({ theme: settings.theme === 'night' ? 'day' : 'night' })}
            className="ms-auto w-9 h-9 rounded-full surface-2 flex items-center justify-center app-text hover:bg-primary/10 transition-colors"
            title={t('theme')}
          >
            {settings.theme === 'night' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>
        )}
      </div>
    </header>
  )
}

function BottomNav() {
  const { t } = useApp()
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 flex justify-center px-4"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
    >
      <div className="bg-[rgb(var(--surface)/0.95)] backdrop-blur border app-line rounded-3xl shadow-2xl flex items-stretch px-2 py-1.5 gap-0.5">
        {TABS.map(tab =>
          tab.center ? (
            <NavLink key={tab.to} to={tab.to} className="flex flex-col items-center justify-center px-3">
              <span className="hero-grad text-white w-14 h-14 rounded-2xl shadow-xl flex items-center justify-center border-4 border-[rgb(var(--color-bg))] -mt-7 active:scale-90 transition-transform">
                <PlusCircle className="w-7 h-7" />
              </span>
              <span className="app-muted text-[10px] font-bold mt-0.5">{t(tab.label)}</span>
            </NavLink>
          ) : (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) => `relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 min-w-[52px] rounded-2xl transition-colors ${isActive ? 'text-primary' : 'app-muted hover:text-primary/70'}`}
            >
              {({ isActive }) => (
                <>
                  <tab.icon
                    className={`w-6 h-6 transition-transform duration-200 ${isActive ? 'scale-110' : ''}`}
                    strokeWidth={isActive ? 2.4 : 1.9}
                    fill={isActive ? 'currentColor' : 'none'}
                  />
                  <span className={`text-[10px] ${isActive ? 'font-extrabold' : 'font-bold'}`}>{t(tab.label)}</span>
                </>
              )}
            </NavLink>
          )
        )}
      </div>
    </nav>
  )
}

function SideNav() {
  const { t } = useApp()
  return (
    <aside className="hidden md:flex md:w-56 shrink-0 flex-col border-e app-line surface p-4 gap-1">
      <div className="flex items-center gap-2 px-2 mb-5">
        <img src={LOGO} alt="Fayed+" className="w-9 h-9 rounded-xl" />
        <div className="leading-tight">
          <span className="font-display font-extrabold app-text">{t('appName')}<span className="text-primary">+</span></span>
          <span className="block app-muted text-[10px] font-bold">{t('appNameEn')}</span>
        </div>
      </div>
      {TABS.map(tab => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.to === '/'}
          className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 font-bold text-sm transition-all ${isActive ? 'hero-grad text-white shadow-md' : 'app-text hover:bg-primary/10'}`}
        >
          <tab.icon className="w-5 h-5" />
          {t(tab.label)}
        </NavLink>
      ))}
      <div className="mt-auto px-2">
        <p className="text-secondary font-display font-extrabold text-xs">{t('tagline')}</p>
      </div>
    </aside>
  )
}

function FloatingActions() {
  const { t } = useApp()
  const items = [
    { to: '/prices', icon: TrendingDown, label: t('tabPrices'), grad: 'linear-gradient(135deg,#059669,#0d9488)' },
    { to: '/workers', icon: Wrench, label: t('tabWorkers'), grad: 'linear-gradient(135deg,#3b82f6,#06b6d4)' },
    { to: '/add', icon: PlusCircle, label: t('tabAdd'), grad: 'linear-gradient(135deg,#f59e0b,#f97316)' },
  ]
  return (
    <div className="fixed z-30 end-3 md:end-6 bottom-24 md:bottom-6 flex flex-col items-end gap-2.5">
      {items.map((it, i) => (
        <NavLink
          key={it.to}
          to={it.to}
          className="group flex items-center gap-2 rise"
          style={{ animationDelay: `${120 + i * 70}ms` }}
        >
          <span className="pointer-events-none opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 rounded-full bg-black/75 text-white text-[11px] font-extrabold px-2.5 py-1 whitespace-nowrap">
            {it.label}
          </span>
          <span
            className="w-12 h-12 rounded-2xl text-white shadow-xl shadow-black/20 flex items-center justify-center active:scale-90 hover:scale-105 transition-transform duration-200 ring-1 ring-white/25"
            style={{ background: it.grad }}
          >
            <it.icon className="w-5 h-5" strokeWidth={2.1} />
          </span>
        </NavLink>
      ))}
    </div>
  )
}

function Shell() {
  const { settings } = useApp()
  const { pathname } = useLocation()

  // onboarding gate
  if (!settings.onboarded || !settings.name) {
    return (
      <div className="h-full">
        <Onboarding />
      </div>
    )
  }

  const fullScreen = pathname.startsWith('/listing/') || pathname.startsWith('/chat/')
  const showNav = !fullScreen && pathname !== '/add'

  return (
    <div className="h-full flex">
      {showNav && <SideNav />}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {!fullScreen && <Header />}
        <main className="flex-1 min-h-0 overflow-hidden">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/prices" element={<MarketPrices />} />
            <Route path="/prices/:country/:cat/:grp" element={<ProductDetail />} />
            <Route path="/workers" element={<Workers />} />
            <Route path="/soon" element={<ComingSoon />} />
            <Route path="/section/:id" element={<Section />} />
            <Route path="/listing/:id" element={<ListingDetail />} />
            <Route path="/add" element={<AddListing />} />
            <Route path="/chats" element={<Chats />} />
            <Route path="/chat/:convId" element={<ChatRoom />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
      </div>
      {showNav && <BottomNav />}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AppProvider>
  )
}
