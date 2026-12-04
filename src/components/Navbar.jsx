import React from 'react'
import { NavLink } from 'react-router-dom'
import { Scissors, Shirt, Ruler, Grid, Info } from 'lucide-react'

export default function Navbar() {
  const navItems = [
    { path: '/', label: 'Home', icon: Scissors },
    { path: '/customizer', label: 'Suit Studio', icon: Shirt },
    { path: '/measurements', label: '3D Fitting', icon: Ruler },
    { path: '/collections', label: 'Collections', icon: Grid },
    { path: '/about', label: 'About Atelier', icon: Info },
  ]

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">

        {/* Brand Logo Link */}
        <NavLink to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <Scissors className="w-5 h-5 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-wider text-white font-serif block leading-none">
              TAILOR<span className="bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">FIT</span>
            </span>
            <span className="text-[10px] tracking-widest text-amber-400 uppercase font-medium">
              Tailoring Atelier
            </span>
          </div>
        </NavLink>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-900/60 p-1.5 rounded-2xl border border-slate-800">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${isActive
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* CTA Button */}
        <div className="flex items-center gap-3">
          <NavLink
            to="/customizer"
            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 transition-all shadow-lg flex items-center gap-2"
          >
            <Shirt className="w-4 h-4" />
            <span>Customize Suit</span>
          </NavLink>
        </div>

      </div>
    </header>
  )
}
