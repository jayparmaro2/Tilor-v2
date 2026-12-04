import React from 'react'
import {
  Chart01Icon,
  Money01Icon,
  UserIcon,
  ShoppingBag01Icon
} from 'hugeicons-react'
import { useCustomersData, useOrdersData } from '../hooks/useAtelierData'

export default function Reports() {
  const { data: orders, error: ordersError, refetch: refetchOrders } = useOrdersData()
  const { data: customers, error: customersError, refetch: refetchCustomers } = useCustomersData()

  // Calculations
  const totalRevenue = (orders || []).reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  const totalGarments = (orders || []).reduce(
    (sum, o) => sum + o.items.reduce((iSum, i) => iSum + (i.qty || 1), 0),
    0
  )
  const avgOrderValue = orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0

  // Garment Category Breakdown
  const categoryCounts = {}
  ;(orders || []).forEach((o) => {
    o.items.forEach((i) => {
      categoryCounts[i.dressType] = (categoryCounts[i.dressType] || 0) + (i.qty || 1)
    })
  })

  // Sorted Top Customers by Spend
  const topCustomers = [...(customers || [])].sort((a, b) => (b.totalSpend || 0) - (a.totalSpend || 0))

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
      
      {/* Page Action Header */}
      <div className="flex justify-between items-center border-b border-[#edf0f5] pb-4">
        <div>
          <h2 className="text-xl display-font font-bold text-[#171725]">Atelier Business & Performance Reports</h2>
          <p className="text-xs text-black/50">Comprehensive revenue metrics, garment breakdown, and client analytics.</p>
        </div>
      </div>

      {/* Top 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-black/5 flex items-center justify-center text-black/70 font-bold shrink-0">
            <Money01Icon className="size-5 text-black" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Total Atelier Revenue</p>
            <p className="text-lg font-extrabold text-[#171725]">₹{totalRevenue.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold shrink-0">
            <ShoppingBag01Icon className="size-5" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Garments Tailored</p>
            <p className="text-lg font-extrabold text-emerald-700">{totalGarments} Garments</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-black/5 flex items-center justify-center text-black/70 font-bold shrink-0">
            <UserIcon className="size-5 text-black" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Active Clients</p>
            <p className="text-lg font-extrabold text-[#171725]">{customers.length} Clients</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-black/5 flex items-center justify-center text-black/70 font-bold shrink-0">
            <Chart01Icon className="size-5 text-black" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Average Commission Value</p>
            <p className="text-lg font-extrabold text-[#171725]">₹{avgOrderValue.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Garments Volume & Category Breakdown Card */}
      <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
        <div className="border-b border-[#edf0f5] pb-3">
          <h3 className="font-bold text-[#171725] text-sm">Garments Volume & Category Breakdown</h3>
          <p className="text-xs text-black/50">Most requested dress types crafted in workshop.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(categoryCounts).map(([category, count]) => {
            const percentage = totalGarments > 0 ? Math.round((count / totalGarments) * 100) : 0
            return (
              <div key={category} className="space-y-1.5 p-3 bg-[#f8f9fc] rounded-xl border border-[#eceef4] text-xs">
                <div className="flex justify-between font-bold text-[#171725]">
                  <span>{category}</span>
                  <span>{count} pcs ({percentage}%)</span>
                </div>
                <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-[#eceef4]">
                  <div
                    className="h-full bg-black rounded-full"
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Top Clients Leaderboard */}
      <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-3">
        <div className="border-b border-[#edf0f5] pb-3">
          <h3 className="font-bold text-[#171725] text-sm">Top Clients Leaderboard</h3>
          <p className="text-xs text-black/50">Clients ranked by total spend and tailoring history.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#f8f9fc] border-b border-[#eceef4] text-black/50 uppercase font-bold text-[11px]">
                <th className="p-3">Rank</th>
                <th className="p-3">Client Name</th>
                <th className="p-3">Phone Number</th>
                <th className="p-3 text-center">Measurements</th>
                <th className="p-3 text-center">Orders Count</th>
                <th className="p-3 text-right">Total Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eceef4]">
              {topCustomers.map((cust, rank) => (
                <tr key={cust.id} className="hover:bg-[#f8f9fc]/50">
                  <td className="p-3 font-bold text-black/40">#{rank + 1}</td>
                  <td className="p-3 font-bold text-[#171725]">
                    {cust.name} {cust.isFavorite && <span className="text-amber-500">★</span>}
                  </td>
                  <td className="p-3 text-black/60 font-mono">{cust.phone}</td>
                  <td className="p-3 text-center font-semibold">{cust.measurementsCount || 0} Sheets</td>
                  <td className="p-3 text-center font-bold text-emerald-700">{cust.ordersCount || 1} Orders</td>
                  <td className="p-3 text-right font-bold text-sm text-[#171725]">
                    ₹{(cust.totalSpend || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
