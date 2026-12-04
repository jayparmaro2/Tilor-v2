import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Calendar01Icon,
  Alert02Icon,
  ViewIcon,
  ShoppingBag01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon
} from 'hugeicons-react'
import { useCalendarEventsData, useOrdersData } from '../hooks/useAtelierData'

export default function Calendar() {
  const navigate = useNavigate()
  const { data: orders, loading: ordersLoading, error: ordersError, refetch: refetchOrders } = useOrdersData()
  const { data: calendarEvents, loading: eventsLoading, error: eventsError, refetch: refetchEvents } = useCalendarEventsData()

  const today = new Date()
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  // Current Calendar Month & Year State (Default: Today)
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState(todayIso)

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  // Month Switcher Handlers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(currentYear - 1)
    } else {
      setCurrentMonth(currentMonth - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(currentYear + 1)
    } else {
      setCurrentMonth(currentMonth + 1)
    }
  }

  const handleResetToday = () => {
    const now = new Date()
    const nowIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    setCurrentMonth(now.getMonth())
    setCurrentYear(now.getFullYear())
    setSelectedDate(nowIso)
  }

  // Calculate dynamic days matrix for current month & year
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate()
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay() // 0 for Sun, 6 for Sat

  const daysInMonth = Array.from({ length: totalDays }, (_, i) => {
    const dayNum = i + 1
    const mStr = currentMonth + 1 < 10 ? `0${currentMonth + 1}` : `${currentMonth + 1}`
    const dStr = dayNum < 10 ? `0${dayNum}` : `${dayNum}`
    const fullDate = `${currentYear}-${mStr}-${dStr}`

    // Match all orders with deliveryDate on this date and calendar events on this date
    const matchedOrders = (orders || []).filter((o) => o.deliveryDate === fullDate)
    const matchedEvents = (calendarEvents || []).filter(
      (ev) => ev.date === fullDate && ev.status !== 'Cancelled'
    )
    const totalCount = matchedOrders.length + matchedEvents.length
    const hasDelivery = totalCount > 0
    const isUrgentDelivery = matchedOrders.some((o) => o.isUrgent)
    const count = totalCount

    return { dayNum, fullDate, hasDelivery, isUrgentDelivery, count }
  })

  // Selected date orders & calendar events
  const activeOrdersForDate = (orders || []).filter((o) => o.deliveryDate === selectedDate)
  const activeEventsForDate = (calendarEvents || []).filter(
    (ev) => ev.date === selectedDate && ev.status !== 'Cancelled'
  )

  return (
    <div className="space-y-6 pt-1">
      {(ordersError || eventsError) && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center justify-between">
          <span>{ordersError || eventsError}</span>
          <button
            type="button"
            onClick={() => {
              refetchOrders()
              refetchEvents()
            }}
            className="underline font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      
      {/* Top Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-black/5 flex items-center justify-center text-black/70 font-bold shrink-0">
            <Calendar01Icon className="size-5 text-black" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Scheduled Deliveries</p>
            <p className="text-lg font-extrabold text-[#171725]">{orders.length} Orders</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 font-bold shrink-0">
            <Alert02Icon className="size-5" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Urgent Deliveries</p>
            <p className="text-lg font-extrabold text-rose-700">{orders.filter((o) => o.isUrgent && !o.isCompleted).length}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold shrink-0">
            <ShoppingBag01Icon className="size-5" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Active Commissions</p>
            <p className="text-lg font-extrabold text-emerald-700">{orders.filter((o) => !o.isCompleted).length}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-black/5 flex items-center justify-center text-black/70 font-bold shrink-0">
            <Calendar01Icon className="size-5 text-black" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Completed Deliveries</p>
            <p className="text-lg font-extrabold text-[#171725]">{orders.filter((o) => o.isCompleted).length}</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Dynamic Calendar Matrix & Schedule Details Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Interactive Calendar Matrix */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
          
          {/* Header & Month Navigation Controls */}
          <div className="flex items-center justify-between border-b border-[#edf0f5] pb-3">
            <div className="flex items-center gap-2">
              <Calendar01Icon className="size-5 text-black/60" />
              <h2 className="text-base font-bold text-[#171725] display-font">
                {monthNames[currentMonth]} {currentYear} Atelier Schedule
              </h2>
            </div>

            {/* Next / Prev Month Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleResetToday}
                className="px-2.5 py-1 text-xs font-bold bg-[#f8f9fc] border border-[#eceef4] rounded-lg hover:bg-black/5 text-black/70 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                title="Previous Month"
                className="p-1.5 rounded-lg bg-white border border-[#eceef4] text-black/70 hover:text-black hover:bg-black/5 cursor-pointer flex items-center justify-center"
              >
                <ArrowLeft01Icon className="size-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                title="Next Month"
                className="p-1.5 rounded-lg bg-white border border-[#eceef4] text-black/70 hover:text-black hover:bg-black/5 cursor-pointer flex items-center justify-center"
              >
                <ArrowRight01Icon className="size-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-black/50 uppercase pb-1">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Month Days Grid */}
          <div className="grid grid-cols-7 gap-1.5 text-xs">
            {/* Empty slots before day 1 */}
            {Array.from({ length: firstDayIndex }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-16 bg-[#f8f9fc]/40 rounded-xl border border-transparent"></div>
            ))}

            {daysInMonth.map((day) => {
              const isSelected = selectedDate === day.fullDate
              return (
                <button
                  key={day.fullDate}
                  type="button"
                  onClick={() => setSelectedDate(day.fullDate)}
                  className={`h-16 p-1.5 rounded-xl border transition-all flex flex-col justify-between text-left cursor-pointer ${
                    isSelected
                      ? 'bg-black text-white border-black shadow-md font-bold'
                      : 'bg-white hover:bg-black/5 border-[#eceef4] text-black'
                  }`}
                >
                  <span className="font-bold text-xs">{day.dayNum}</span>

                  <div className="flex flex-wrap gap-1">
                    {day.hasDelivery && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${
                          day.isUrgentDelivery
                            ? isSelected ? 'bg-rose-500 text-white' : 'bg-rose-50 text-rose-700 border border-rose-200'
                            : isSelected ? 'bg-white/20 text-white' : 'bg-black/10 text-black'
                        }`}
                      >
                        {day.isUrgentDelivery ? '🚨 Urgent' : day.count > 1 ? `📦 ${day.count} Orders` : '📦 Delivery'}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-4 pt-2 text-[11px] text-black/50 border-t border-[#edf0f5]">
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="size-2.5 rounded-full bg-rose-500"></span> Urgent Target Delivery
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="size-2.5 rounded-full bg-black"></span> Standard Delivery Date
            </span>
          </div>
        </div>

        {/* Right Col: Selected Date Schedule Details */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
          <div className="border-b border-[#edf0f5] pb-3">
            <h3 className="font-bold text-[#171725] text-sm">Schedule for {selectedDate}</h3>
            <p className="text-xs text-black/50">Promised order deliveries on this day.</p>
          </div>

          <div className="space-y-3 max-h-125 overflow-y-auto pr-1">
            
            {/* Scheduled Deliveries & Appointments */}
            {(ordersLoading || eventsLoading) && activeOrdersForDate.length === 0 && activeEventsForDate.length === 0 ? (
              <div className="p-6 text-center text-black/40 text-xs bg-[#f8f9fc] rounded-xl border border-[#eceef4]">
                Loading schedule...
              </div>
            ) : activeOrdersForDate.length > 0 || activeEventsForDate.length > 0 ? (
              <div className="space-y-2">
                {activeOrdersForDate.length > 0 && (
                  <>
                    <span className="font-bold text-black/60 text-xs tracking-wider uppercase">
                      Promised Deliveries ({activeOrdersForDate.length})
                    </span>
                    {activeOrdersForDate.map((ord) => (
                      <div key={ord.id} className="p-3.5 bg-[#f8f9fc] border border-[#eceef4] rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-[#171725]">{ord.clientName} ({ord.id})</span>
                          {ord.isUrgent ? (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold border border-rose-200">
                              Urgent
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-black/5 text-black font-semibold">
                              Normal
                            </span>
                          )}
                        </div>
                        <p className="text-black/70">Items: <strong>{ord.items.map((i) => i.dressType).join(', ')}</strong></p>
                        <div className="flex justify-between items-center pt-2 border-t border-[#edf0f5] text-[11px]">
                          <span className="font-bold text-[#171725]">₹{ord.totalPrice.toLocaleString()}</span>
                          <button
                            onClick={() => navigate(`/orders/${ord.id}`)}
                            className="text-black/70 hover:text-black font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ViewIcon className="size-3.5" /> View Order
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                )}

                {activeEventsForDate.length > 0 && (
                  <>
                    <span className="font-bold text-black/60 text-xs tracking-wider uppercase block pt-2">
                      Scheduled Appointments ({activeEventsForDate.length})
                    </span>
                    {activeEventsForDate.map((ev) => (
                      <div key={ev.id} className="p-3.5 bg-[#f8f9fc] border border-[#eceef4] rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-[#171725]">{ev.title}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-black/5 text-black font-semibold">
                            {ev.eventType.replace(/_/g, ' ')}
                          </span>
                        </div>
                        {ev.customerName && (
                          <p className="text-black/70">Client: <strong>{ev.customerName}</strong></p>
                        )}
                        {ev.notes && <p className="text-black/50 italic">{ev.notes}</p>}
                        {ev.orderNumber && (
                          <div className="flex justify-end pt-2 border-t border-[#edf0f5] text-[11px]">
                            <button
                              onClick={() => navigate(`/orders/${ev.orderNumber}`)}
                              className="text-black/70 hover:text-black font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <ViewIcon className="size-3.5" /> View Order
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-black/40 italic text-xs bg-[#f8f9fc] rounded-xl border border-[#eceef4]">
                No order deliveries scheduled for {selectedDate}.
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  )
}
