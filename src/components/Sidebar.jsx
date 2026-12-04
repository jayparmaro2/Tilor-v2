import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Tooltip } from '@heroui/react'
import {
  DashboardSquare02Icon,
  ClothesIcon,
  UserIcon,
  RulerIcon,
  Calendar01Icon,
  Money01Icon,
  Chart01Icon,
  Settings01Icon,
  SidebarLeft01Icon
} from 'hugeicons-react'
import { useAtelier } from '../hooks/useAtelier'
import { useOrdersData } from '../hooks/useAtelierData'

export default function Sidebar({ isCollapsed: controlledCollapsed, setIsCollapsed: setControlledCollapsed }) {
  const [internalCollapsed, setInternalCollapsed] = useState(false)
  const { atelierSettings } = useAtelier()
  const { data: orders } = useOrdersData()

  const activeOrdersCount = (orders || []).filter((o) => !o.isCompleted && o.orderStatus !== 'Cancelled').length
  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed
  const setIsCollapsed = setControlledCollapsed || setInternalCollapsed

  const mainNav = [
    { path: '/', label: 'Dashboard', icon: DashboardSquare02Icon },
    { path: '/orders', label: 'Orders', icon: ClothesIcon, badge: activeOrdersCount > 0 ? String(activeOrdersCount) : null },
    { path: '/customers', label: 'Customers', icon: UserIcon },
    { path: '/measurements', label: 'Measurements', icon: RulerIcon },
    { path: '/calendar', label: 'Calendar', icon: Calendar01Icon },
    { path: '/billing', label: 'Billing', icon: Money01Icon },
    { path: '/reports', label: 'Reports', icon: Chart01Icon },
    { path: '/settings', label: 'Settings', icon: Settings01Icon },
  ]

  return (
    <aside
      className={`${isCollapsed ? 'w-20' : 'w-64'
        } flex flex-col justify-between fixed h-full transition-all duration-300 z-30 select-none`}
    >
      <div>
        {/* Logo & Collapse Header */}
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} h-17 p-4 transition-all duration-300`}>
          {!isCollapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden whitespace-nowrap">
              <span className="text-xl font-bold text-black uppercase tracking-tight leading-none display-font">
                {atelierSettings?.studioName || 'TailorFit.co'}
              </span>
            </div>
          )}

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="size-9 rounded-lg text-black/50 hover:text-black hover:shadow-md hover:bg-white flex items-center justify-center transition-all duration-300 cursor-pointer shrink-0"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            <SidebarLeft01Icon className={`size-5 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Navigation Sections */}
        <div className={`flex-1 p-4 transition-all duration-300`}>
          {!isCollapsed && (
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#171725]/50 pb-3 transition-opacity duration-200">
              Main Menu
            </p>
          )}

          <nav className="flex flex-col gap-1.5">
            {mainNav.map((item) => {
              const Icon = item.icon

              const linkContent = (
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `flex items-center ${isCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'} rounded-xl border text-sm font-semibold transition-all duration-300 relative group w-full ${isActive
                      ? 'text-[#171725] font-bold bg-white shadow-xs border-[#edf0f5]'
                      : 'text-black/60 hover:text-[#171725] hover:bg-white/60 border-transparent'
                    }`
                  }
                >
                  <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Icon className="size-5 shrink-0" />
                    {!isCollapsed && (
                      <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                        {item.label}
                      </span>
                    )}
                  </div>

                  {/* Badge in expanded mode */}
                  {item.badge && !isCollapsed && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-[#f1f2f6] text-[#696974]">
                      {item.badge}
                    </span>
                  )}

                  {/* Collapsed dot badge indicator */}
                  {item.badge && isCollapsed && (
                    <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#b88574]" />
                  )}
                </NavLink>
              )

              if (isCollapsed) {
                return (
                  <Tooltip key={item.label} delay={50} closeDelay={50}>
                    <Tooltip.Trigger className="w-full">
                      {linkContent}
                    </Tooltip.Trigger>
                    <Tooltip.Content
                      placement="right"
                      showArrow
                      className="bg-[#171725] text-white text-sm font-semibold px-3 py-2 rounded-xl shadow-xl flex items-center gap-3"
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="text-xs px-1.5 py-0.5 rounded-full font-bold bg-white/20 text-white">
                          {item.badge}
                        </span>
                      )}
                    </Tooltip.Content>
                  </Tooltip>
                )
              }

              return <React.Fragment key={item.label}>{linkContent}</React.Fragment>
            })}
          </nav>
        </div>
      </div>
    </aside >
  )
}
