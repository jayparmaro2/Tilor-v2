import React from 'react'
import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import Measurements from './pages/Measurements'
import Orders from './pages/Orders'
import CreateOrder from './pages/CreateOrder'
import OrderDetails from './pages/OrderDetails'
import Calendar from './pages/Calendar'
import Billing from './pages/Billing'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="measurements" element={<Measurements />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/new" element={<CreateOrder />} />
        <Route path="orders/:orderId" element={<OrderDetails />} />
        <Route path="orders/:orderId/edit" element={<CreateOrder />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="billing" element={<Billing />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  )
}

