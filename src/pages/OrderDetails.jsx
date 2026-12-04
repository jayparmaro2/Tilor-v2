import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@heroui/react'
import {
  ArrowLeft01Icon,
  PrinterIcon,
  CheckmarkCircle01Icon,
  Alert02Icon,
  ShoppingBag01Icon,
  Cancel01Icon,
  ViewIcon,
  PencilEdit02Icon
} from 'hugeicons-react'
import { downloadOrderPdf } from '../utils/receiptPdf'
import { useAtelier } from '../hooks/useAtelier'
import { useOrdersData } from '../hooks/useAtelierData'

export default function OrderDetails() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { atelierSettings } = useAtelier()
  const { data: orders, loading } = useOrdersData()
  const [activeLightboxImage, setActiveLightboxImage] = useState(null)

  const viewingOrder = (orders || []).find(
    (o) => o.id === orderId || o.documentId === orderId || o.orderNumber === orderId
  )

  // Download A4 Order PDF
  const handlePrintA4Bill = (order) => {
    downloadOrderPdf(order, atelierSettings)
  }

  if (loading && !viewingOrder) {
    return (
      <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center text-xs text-black/50 max-w-xl mx-auto mt-8 shadow-xs">
        Loading order details...
      </div>
    )
  }

  if (!viewingOrder) {
    return (
      <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center space-y-4 max-w-xl mx-auto mt-8 shadow-xs">
        <div className="size-12 rounded-full bg-rose-50 flex items-center justify-center mx-auto text-rose-600">
          <ShoppingBag01Icon className="size-6" />
        </div>
        <h3 className="text-base font-bold text-[#171725]">Order Not Found</h3>
        <p className="text-xs text-black/50">
          The requested commission order ID <code className="font-bold text-black">{orderId}</code> could not be found.
        </p>
        <Button
          variant="solid"
          onPress={() => navigate('/orders')}
          className="px-4 py-2 rounded-xl bg-black text-white text-xs font-semibold cursor-pointer"
        >
          ← Back to Orders List
        </Button>
      </div>
    )
  }

  const balance = Math.max(0, viewingOrder.totalPrice - viewingOrder.advancePayment)

  return (
    <div className="flex-1 p-4 pt-0">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#edf0f5] pb-4 mb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="p-2 rounded-xl bg-white border border-[#eceef4] text-black/70 hover:text-black hover:bg-black/5 transition-colors cursor-pointer"
          >
            <ArrowLeft01Icon className="size-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl display-font font-bold text-[#171725]">
                Order {viewingOrder.id}
              </h2>
              {viewingOrder.isUrgent && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-extrabold text-[10px] flex items-center gap-1">
                  <Alert02Icon className="size-3 text-rose-600" /> Urgent
                </span>
              )}
              {viewingOrder.isCompleted ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-[10px] flex items-center gap-1">
                  <CheckmarkCircle01Icon className="size-3 text-emerald-600" /> Completed
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                  In Progress
                </span>
              )}
            </div>
            <p className="text-xs text-black/50">Created on {viewingOrder.dateCreated} • Target Delivery: {viewingOrder.deliveryDate}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="px-4 py-2 bg-white border border-[#eceef4] text-black font-semibold rounded-xl text-xs hover:bg-black/5 cursor-pointer"
          >
            Back to Orders List
          </button>
          <Button
            type="button"
            variant="solid"
            onPress={() => navigate(`/orders/${viewingOrder.id}/edit`)}
            className="px-4 py-2 bg-white border border-[#eceef4] text-black hover:bg-black/5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <PencilEdit02Icon className="size-4" /> Edit Order
          </Button>
          <Button
            type="button"
            variant="solid"
            onPress={() => handlePrintA4Bill(viewingOrder)}
            className="px-4 py-2 bg-black hover:bg-black/80 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <PrinterIcon className="size-4" /> Print A4 Invoice
          </Button>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-4">

        {/* Client Profile Card */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-3">
          <h3 className="font-bold text-[#171725] text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-[#edf0f5] pb-2">Client Profile</h3>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-linear-to-br from-[#2b2b36] to-[#171725] text-white font-bold text-xs flex items-center justify-center shrink-0 uppercase shadow-2xs">
              {viewingOrder.clientAvatar}
            </div>
            <div>
              <p className="font-bold text-sm text-[#171725]">{viewingOrder.clientName}</p>
              <p className="text-xs text-black/60 font-mono">{viewingOrder.clientPhone}</p>
              {viewingOrder.clientEmail && <p className="text-[11px] text-black/40">{viewingOrder.clientEmail}</p>}
            </div>
          </div>
        </div>

        {/* Financial & Payment Card */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-3">
          <h3 className="font-bold text-[#171725] text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-[#edf0f5] pb-2">Financial Summary</h3>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-black/60">Total Order Amount:</span>
              <span className="font-bold text-[#171725]">₹{viewingOrder.totalPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/60">Advance Payment ({viewingOrder.paymentMethod}):</span>
              <span className="font-bold text-emerald-700">₹{viewingOrder.advancePayment.toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[#edf0f5]">
              <span className="font-bold text-black/80">Remaining Balance:</span>
              <span className="font-bold text-amber-700 text-sm">₹{balance.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Order Status & Schedule Card */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-3">
          <h3 className="font-bold text-[#171725] text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-[#edf0f5] pb-2">Order Status & Schedule</h3>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-black/60">Target Delivery Date:</span>
              <span className="font-bold text-[#171725]">{viewingOrder.deliveryDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/60">Payment Status:</span>
              <span className="font-bold px-2 py-0.5 rounded bg-black/5 text-[#171725]">
                {viewingOrder.paymentStatus}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Itemized Garment List Table */}
      <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-3 mb-4">
        <h3 className="font-bold text-[#171725] text-sm flex items-center gap-2 border-b border-[#edf0f5] pb-3"> Garment Items & Pricing Breakdown</h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#f8f9fc] border-b border-[#eceef4] text-black/50 uppercase font-bold text-[11px]">
                <th className="p-3">#</th>
                <th className="p-3">Dress Type</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Price</th>
                <th className="p-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eceef4]">
              {viewingOrder.items.map((item, i) => (
                <tr key={item.id || i} className="hover:bg-[#f8f9fc]/50">
                  <td className="p-3 font-bold text-black/40">{i + 1}</td>
                  <td className="p-3 font-bold text-[#171725]">{item.dressType}</td>
                  <td className="p-3 text-center font-bold">{item.qty || 1}</td>
                  <td className="p-3 text-right font-semibold">₹{(item.price || 0).toLocaleString()}</td>
                  <td className="p-3 text-right font-bold text-[#171725]">₹{((item.price || 0) * (item.qty || 1)).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#f8f9fc] font-bold text-xs border-t border-[#eceef4]">
                <td colSpan={4} className="p-3 text-right text-black/70">Grand Total:</td>
                <td className="p-3 text-right text-sm text-[#171725]">₹{viewingOrder.totalPrice.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Special Notes & Attached Design Sketches */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5  mb-4">
        {viewingOrder.notes && (
          <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-2">
            <h3 className="font-bold text-[#171725] text-xs uppercase tracking-wider border-b border-[#edf0f5] pb-2">
              Special Instructions / Fitting Notes
            </h3>
            <p className="text-xs text-black/70 leading-relaxed bg-[#f8f9fc] p-3 rounded-xl border border-[#eceef4]">
              {viewingOrder.notes}
            </p>
          </div>
        )}

        {viewingOrder.designImages && viewingOrder.designImages.length > 0 && (
          <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-3">
            <h3 className="font-bold text-[#171725] text-xs uppercase tracking-wider border-b border-[#edf0f5] pb-2 flex items-center justify-between">
              <span>Attached Design Sketches ({viewingOrder.designImages.length})</span>
              <span className="text-[10px] text-black/40 normal-case font-normal">Click image to view full screen</span>
            </h3>
            <div className="flex flex-wrap gap-3">
              {viewingOrder.designImages.map((img, i) => (
                <div
                  key={i}
                  onClick={() => setActiveLightboxImage(img)}
                  className="relative group size-24 rounded-2xl overflow-hidden border border-[#eceef4] shadow-2xs cursor-pointer hover:border-black/40 hover:shadow-md transition-all"
                  title="Click for full view lightbox"
                >
                  <img src={img} alt={`Design sketch ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <ViewIcon className="size-5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* LIGHTBOX MODAL FOR FULL SCREEN IMAGE PREVIEW */}
      {activeLightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setActiveLightboxImage(null)}
              className="absolute -top-12 right-0 bg-white/20 hover:bg-white/40 text-white p-2 rounded-full backdrop-blur-md cursor-pointer transition-all flex items-center gap-1 text-xs font-bold px-3"
              title="Close Preview"
            >
              <Cancel01Icon className="size-4" /> Close
            </button>
            <img
              src={activeLightboxImage}
              alt="Full view design sketch"
              className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl border border-white/20"
            />
          </div>
        </div>
      )}

    </div>
  )
}
