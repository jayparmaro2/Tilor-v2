import React, { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import AuthModal from '../components/AuthModal'
import { useAtelier } from '../hooks/useAtelier'

const pageHeaders = {
  '/': {
    title: 'Dashboard',
    subtitle: "Welcome back. Here's what's happening today."
  },
  '/orders': {
    title: 'Orders',
    subtitle: 'Track commissions, cutting, and stitching progress.'
  },
  '/customers': {
    title: 'Customers',
    subtitle: 'Manage client profiles, measurements, and tailoring history.'
  },
  '/measurements': {
    title: 'Measurement Book',
    subtitle: 'All customer body measurements in one place.'
  },
  '/calendar': {
    title: 'Calendar',
    subtitle: 'Schedule client trials, fittings, and promised delivery dates.'
  },
  '/billing': {
    title: 'Billing & Invoices',
    subtitle: 'Manage client payments, fabric deposits, and invoices.'
  },
  '/reports': {
    title: 'Reports & Analytics',
    subtitle: 'Performance metrics, completed garments, and atelier revenue.'
  },
  '/gallery': {
    title: 'Fabric & Gallery',
    subtitle: 'Lookbook styles, fabrics, patterns, and design inspirations.'
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Manage atelier preferences, profile, and workshop settings.'
  }
}

export default function MainLayout() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { atelierSettings, settingsLoaded, backendOnline, refreshAtelierSettings } = useAtelier()
  const masterName = atelierSettings?.masterTailorName || 'Hitesh Master'
  const avatarSrc =
    atelierSettings?.logoUrl ||
    (settingsLoaded
      ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80'
      : '')

  const currentPath = location.pathname
  let currentHeader = pageHeaders[currentPath]

  if (!currentHeader) {
    if (currentPath === '/orders/new') {
      currentHeader = {
        title: 'Create Order',
        subtitle: 'Record client measurements, dress items, and payment terms.'
      }
    } else if (currentPath.endsWith('/edit')) {
      const editOrderId = currentPath.replace('/orders/', '').replace('/edit', '')
      currentHeader = {
        title: `Edit Order ${editOrderId}`,
        subtitle: 'Update client items, pricing, delivery schedule, and payment details.'
      }
    } else if (currentPath.startsWith('/orders/')) {
      currentHeader = {
        title: `Order ${currentPath.replace('/orders/', '')}`,
        subtitle: 'View commission specs, financial breakdown, and design sketches.'
      }
    } else {
      currentHeader = {
        title: currentPath.replace('/', '').charAt(0).toUpperCase() + currentPath.replace('/', '').slice(1) || 'Dashboard',
        subtitle: "Welcome back. Here's what's happening today."
      }
    }
  }

  return (
    <div className="min-h-screen flex text-black">
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      <div className={`${isCollapsed ? 'pl-20' : 'pl-64'} flex-1 flex flex-col min-h-screen transition-all duration-300`}>
        <header className="sticky top-0 z-20 backdrop-blur-md h-20 px-4 flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-2xl display-font font-semibold text-black leading-none">
              {currentHeader.title}
            </span>
            <span className="text-sm text-black/50 leading-none">
              {currentHeader.subtitle}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {backendOnline === true && (
              <span
                title="Strapi backend server is connected"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 select-none"
              >
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Connected</span>
              </span>
            )}
            {backendOnline === false && (
              <button
                type="button"
                onClick={() => refreshAtelierSettings()}
                title="Backend server unreachable. Click to retry."
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer select-none"
              >
                <span className="size-2 rounded-full bg-rose-500" />
                <span>Disconnected</span>
              </button>
            )}

            <div onClick={() => navigate('/settings')} className="flex items-center gap-2 cursor-pointer group select-none">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={masterName}
                  className="size-11 rounded-full object-cover shadow-xs border border-white/60 group-hover:ring-2 group-hover:ring-black/10 transition-all"
                />
              ) : (
                <div className="size-11 rounded-full bg-black/10 border border-white/60 shrink-0" />
              )}
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-bold text-black">
                  {masterName}
                </span>
                <span className="text-xs text-black/50">
                  Tailor
                </span>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 pt-0">
          <Outlet />
        </main>
      </div>
      <AuthModal />
    </div>
  )
}
