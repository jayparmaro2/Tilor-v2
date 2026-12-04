import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@heroui/react'
import {
  ShoppingBag01Icon,
  UserGroupIcon,
  Money01Icon,
  Alert02Icon,
  Add01Icon,
  ViewIcon,
  Calendar01Icon,
  CreditCardIcon,
  ArrowRight01Icon
} from 'hugeicons-react'
import { useCustomersData, useOrdersData } from '../hooks/useAtelierData'

export default function Dashboard() {
  const navigate = useNavigate()
  const { data: orders, error: ordersError, refetch: refetchOrders } = useOrdersData()
  const { data: customers, error: customersError, refetch: refetchCustomers } = useCustomersData()

  // Calculations
  const totalRevenue = (orders || []).reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  const totalAdvance = (orders || []).reduce((sum, o) => sum + (o.advancePayment || 0), 0)
  const totalDue = Math.max(0, totalRevenue - totalAdvance)
  const activeOrders = (orders || []).filter((o) => !o.isCompleted)
  const urgentOrders = (orders || []).filter((o) => o.isUrgent && !o.isCompleted)

  // Category counts
  const categoryCounts = {}
  orders.forEach((o) => {
    o.items.forEach((i) => {
      categoryCounts[i.dressType] = (categoryCounts[i.dressType] || 0) + (i.qty || 1)
    })
  })

  return (
    <div className="space-y-6 pt-1">
      {(ordersError || customersError) && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center justify-between">
          <span>{ordersError || customersError}</span>
          <button
            type="button"
            onClick={() => {
              refetchOrders()
              refetchCustomers()
            }}
            className="underline font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      
      {/* Quick Action Welcome Header */}
      <div className="bg-linear-to-r from-[#171725] to-[#2d2d3c] p-6 rounded-2xl text-white shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black display-font tracking-tight">Atelier Studio Command Center</h2>
          <p className="text-xs text-white/70 mt-1">Welcome back. Manage your bespoke commissions, delivery schedules, and client billing.</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="solid"
            onPress={() => navigate('/orders/new')}
            className="px-4 py-2 bg-white text-black font-bold text-xs rounded-xl hover:bg-white/90 shadow-sm cursor-pointer flex items-center gap-1.5"
          >
            <Add01Icon className="size-4" /> New Order
          </Button>

          <Button
            variant="solid"
            onPress={() => navigate('/billing')}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl backdrop-blur-xs cursor-pointer flex items-center gap-1.5"
          >
            <Money01Icon className="size-4" /> View Invoices
          </Button>
        </div>
      </div>

      {/* Top 4 Executive Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Total Revenue */}
        <div
          onClick={() => navigate('/billing')}
          className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer space-y-3"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs text-black/50 font-bold uppercase tracking-wider">Total Atelier Revenue</span>
            <div className="size-9 rounded-xl bg-black/5 flex items-center justify-center text-black">
              <Money01Icon className="size-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#171725]">₹{totalRevenue.toLocaleString()}</p>
          <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
            <span>₹{totalAdvance.toLocaleString()} collected in advance</span>
          </p>
        </div>

        {/* Active Commissions */}
        <div
          onClick={() => navigate('/orders')}
          className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer space-y-3"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs text-black/50 font-bold uppercase tracking-wider">Active Commissions</span>
            <div className="size-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ShoppingBag01Icon className="size-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-extrabold text-[#171725]">{activeOrders.length} Orders</p>
            {urgentOrders.length > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-extrabold border border-rose-200">
                {urgentOrders.length} Urgent
              </span>
            )}
          </div>
          <p className="text-[11px] text-black/50 font-medium">In workshop production pipeline</p>
        </div>

        {/* Outstanding Balance Due */}
        <div
          onClick={() => navigate('/billing')}
          className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer space-y-3"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs text-black/50 font-bold uppercase tracking-wider">Outstanding Balance</span>
            <div className="size-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700">
              <CreditCardIcon className="size-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-800">₹{totalDue.toLocaleString()}</p>
          <p className="text-[11px] text-black/50 font-medium">Balance due upon final delivery</p>
        </div>

        {/* Registered Clients */}
        <div
          onClick={() => navigate('/customers')}
          className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer space-y-3"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs text-black/50 font-bold uppercase tracking-wider">Registered Clients</span>
            <div className="size-9 rounded-xl bg-black/5 flex items-center justify-center text-black">
              <UserGroupIcon className="size-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#171725]">{customers.length} Clients</p>
          <p className="text-[11px] text-black/50 font-medium">Saved measurement profiles</p>
        </div>

      </div>

      {/* Urgent Deliveries High Priority Banner (If any urgent orders exist) */}
      {urgentOrders.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 text-rose-800 font-extrabold text-xs uppercase tracking-wider">
              <Alert02Icon className="size-4 text-rose-600" />
              <span>Urgent Priority Deliveries ({urgentOrders.length})</span>
            </div>
            <button
              onClick={() => navigate('/orders')}
              className="text-xs font-bold text-rose-800 hover:underline cursor-pointer flex items-center gap-1"
            >
              View All Orders <ArrowRight01Icon className="size-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
            {urgentOrders.slice(0, 3).map((ord) => (
              <div
                key={ord.id}
                onClick={() => navigate(`/orders/${ord.id}`)}
                className="p-3 bg-white border border-rose-200 rounded-xl cursor-pointer hover:shadow-sm space-y-1 text-xs"
              >
                <div className="flex justify-between font-bold text-[#171725]">
                  <span>{ord.clientName} ({ord.id})</span>
                  <span className="text-[10px] text-rose-700 font-extrabold">{ord.deliveryDate}</span>
                </div>
                <p className="text-black/60 text-[11px]">Items: {ord.items.map((i) => i.dressType).join(', ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main 2-Column Grid: Active Commissions Table & Popular Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Recent Active Commissions */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
          <div className="border-b border-[#edf0f5] pb-3 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-[#171725] text-sm">Active Commissions List</h3>
              <p className="text-xs text-black/50">Recent active tailoring orders in progress.</p>
            </div>

            <Button
              variant="light"
              onPress={() => navigate('/orders')}
              className="text-xs font-bold text-black cursor-pointer"
            >
              View All Orders
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#f8f9fc] border-b border-[#eceef4] text-black/50 uppercase font-bold text-[11px]">
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Client</th>
                  <th className="p-3">Garment Items</th>
                  <th className="p-3">Target Date</th>
                  <th className="p-3 text-right">Price</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eceef4]">
                {activeOrders.slice(0, 5).map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#f8f9fc]/50">
                    <td className="p-3 font-mono font-bold text-[#171725]">{ord.id}</td>
                    <td className="p-3 font-bold text-[#171725]">
                      {ord.clientName}
                      {ord.isUrgent && <span className="ml-1 text-[10px] text-rose-600 font-extrabold">🚨</span>}
                    </td>
                    <td className="p-3 font-semibold text-black/80">
                      {ord.items.map((i) => i.dressType).join(', ')}
                    </td>
                    <td className="p-3 text-black/70 font-semibold">{ord.deliveryDate}</td>
                    <td className="p-3 text-right font-bold text-[#171725]">₹{ord.totalPrice.toLocaleString()}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => navigate(`/orders/${ord.id}`)}
                        className="p-1.5 rounded-lg hover:bg-black/5 text-black/70 hover:text-black cursor-pointer"
                        title="View Order"
                      >
                        <ViewIcon className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Col: Popular Dress Types & Quick Stats */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-5">
          <div className="border-b border-[#edf0f5] pb-3">
            <h3 className="font-bold text-[#171725] text-sm">Top Dress Categories</h3>
            <p className="text-xs text-black/50">Most commissioned dress types in studio.</p>
          </div>

          <div className="space-y-3">
            {Object.entries(categoryCounts).slice(0, 5).map(([category, count]) => {
              const totalItems = Object.values(categoryCounts).reduce((a, b) => a + b, 0)
              const percentage = totalItems > 0 ? Math.round((count / totalItems) * 100) : 0
              return (
                <div key={category} className="space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-[#171725]">
                    <span>{category}</span>
                    <span>{count} pcs ({percentage}%)</span>
                  </div>
                  <div className="w-full h-2 bg-[#f8f9fc] rounded-full overflow-hidden border border-[#eceef4]">
                    <div
                      className="h-full bg-black rounded-full"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="pt-2 border-t border-[#edf0f5]">
            <Button
              variant="solid"
              onPress={() => navigate('/calendar')}
              className="w-full py-2.5 bg-black hover:bg-black/80 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center justify-center gap-2"
            >
              <Calendar01Icon className="size-4" /> Open Delivery Calendar
            </Button>
          </div>
        </div>

      </div>

    </div>
  )
}
