'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AuthUser, OrderRecord, OrderStatus } from '@/types';
import {
  Download,
  ExternalLink,
  HardDrive,
  RefreshCw,
  Truck,
  Store,
  Loader2,
} from 'lucide-react';

interface Props {
  user: AuthUser;
}

export const OrdersQueueView: React.FC<Props> = ({ user }) => {
  const isStaff =
    user.role === 'employee' ||
    user.role === 'admin' ||
    user.role === 'superadmin';

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs =
        user.role === 'customer'
          ? `?role=customer&email=${encodeURIComponent(user.email)}`
          : '';
      const res = await fetch(`/api/orders${qs}`);
      const data = await res.json();
      if (data.orders) {
        setOrders(data.orders);
        setSelected((prev) =>
          prev
            ? data.orders.find((o: OrderRecord) => o.id === prev.id) ||
              data.orders[0] ||
              null
            : data.orders[0] || null
        );
      }
    } finally {
      setLoading(false);
    }
  }, [user.role, user.email]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusUpdate = async (orderId: string, status: OrderStatus) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) loadOrders();
  };

  const handleAddTracking = async (orderId: string) => {
    const courierName = prompt('Courier Name (Delhivery, DTDC, BlueDart):');
    if (!courierName) return;
    const trackingNumber = prompt('Tracking / AWB Number:');
    if (!trackingNumber) return;

    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        status: 'Dispatched',
        courierName,
        trackingNumber,
        trackingUrl: `https://www.google.com/search?q=${encodeURIComponent(
          `${courierName} tracking ${trackingNumber}`
        )}`,
      }),
    });
    if (res.ok) loadOrders();
  };

  const handleSyncDrive = async (orderId: string) => {
    setSyncingId(orderId);
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, action: 'sync_drive' }),
      });
      const data = await res.json();
      if (data.driveSync?.error) {
        alert(`Google Drive sync notice: ${data.driveSync.error}`);
      } else if (!data.driveSync?.driveEnabled) {
        alert('Google Drive credentials are not configured in .env yet.');
      }
      await loadOrders();
    } finally {
      setSyncingId(null);
    }
  };

  const filtered = orders.filter((o) =>
    filter === 'ALL' ? true : o.status === filter
  );

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-2xl font-black text-white">
            {isStaff ? 'Production Queue & Google Drive Sync' : 'My Calendar Orders'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isStaff
              ? 'Verify UPI screenshots, download raw & ready-to-print PNGs, or open them directly in Google Drive.'
              : 'Track your 5-step custom calendar orders and fulfillment progress.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1.5 self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
        {[
          'ALL',
          'Pending Payment',
          'Order Placed',
          'Artwork Approved',
          'In Printing',
          'Ready for Pickup',
          'Dispatched',
          'Delivered',
        ].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
              filter === st
                ? 'bg-rose-600 text-white'
                : 'bg-slate-900 text-slate-400 border border-slate-800'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading orders...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-5 space-y-3">
            {filtered.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-500">
                No orders matching this filter.
              </div>
            ) : (
              filtered.map((ord) => (
                <div
                  key={ord.id}
                  onClick={() => setSelected(ord)}
                  className={`p-4 rounded-2xl border cursor-pointer space-y-2 transition ${
                    selected?.id === ord.id
                      ? 'bg-slate-800 border-rose-500 ring-1 ring-rose-500/40'
                      : 'bg-slate-900 border-slate-800 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-rose-400">{ord.id}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-950 text-slate-200 border border-slate-700">
                      {ord.status}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <div>
                      <p className="font-bold text-sm text-white">{ord.customerName}</p>
                      <p className="text-slate-400">
                        {ord.size}&quot; · {ord.baseDesignName} · {ord.quantity} pcs
                      </p>
                    </div>
                    <span className="text-sm font-black text-emerald-400">
                      ₹{ord.totalAmount}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-800 text-[10px] text-slate-500">
                    <span>{ord.fulfillmentMethod === 'pickup' ? 'Store Pickup' : 'Delivery'}</span>
                    <span>
                      {ord.driveReadyToPrintUrl ? 'Synced to Google Drive ✓' : 'Local Storage'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-7">
            {selected ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap justify-between items-start gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-lg font-black text-white font-mono">
                      {selected.id}
                    </h3>
                    <p className="text-slate-400">
                      {selected.baseDesignName} · {selected.size}&quot; · {selected.calendarTemplateName} · {selected.frameShapeName}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full font-bold bg-rose-950 text-rose-300 border border-rose-800">
                    {selected.status}
                  </span>
                </div>

                {/* Staff Controls */}
                {isStaff && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Update Production Status
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          'Pending Payment',
                          'Order Placed',
                          'Artwork Approved',
                          'In Printing',
                          'Ready for Pickup',
                          'Dispatched',
                          'Delivered',
                        ] as OrderStatus[]
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusUpdate(selected.id, st)}
                          className={`px-2.5 py-1 rounded-lg font-bold ${
                            selected.status === st
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-900 text-slate-300 border border-slate-800'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleAddTracking(selected.id)}
                        className="px-3 py-1 rounded-lg bg-blue-600 text-white font-bold flex items-center gap-1"
                      >
                        <Truck className="w-3 h-3" /> Add AWB
                      </button>
                    </div>
                  </div>
                )}

                {/* Customer, Fulfillment & Payment Screenshot */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Customer &amp; Fulfillment
                    </span>
                    <p className="font-bold text-white text-sm">{selected.customerName}</p>
                    <p className="text-slate-300 font-mono">{selected.customerPhone}</p>
                    <div className="pt-2 flex items-center gap-1.5 font-bold text-amber-300">
                      {selected.fulfillmentMethod === 'pickup' ? (
                        <>
                          <Store className="w-3.5 h-3.5" /> Store Pickup
                        </>
                      ) : (
                        <>
                          <Truck className="w-3.5 h-3.5" /> Home Delivery
                        </>
                      )}
                    </div>
                    {selected.fulfillmentMethod === 'delivery' && (
                      <p className="text-slate-300">
                        {selected.shippingAddress.street}, {selected.shippingAddress.city},{' '}
                        {selected.shippingAddress.state} - {selected.shippingAddress.pincode}
                      </p>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-amber-400 block mb-1">
                        PhonePe / GPay Screenshot
                      </span>
                      <a
                        href={selected.paymentScreenshotUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-400 font-bold underline"
                      >
                        View Full Proof
                      </a>
                    </div>
                    {selected.paymentScreenshotUrl && (
                      <a href={selected.paymentScreenshotUrl} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selected.paymentScreenshotUrl}
                          alt="Payment"
                          className="w-16 h-16 rounded-xl object-cover border border-slate-700"
                        />
                      </a>
                    )}
                  </div>
                </div>

                {/* Google Drive & Print Files Section */}
                {isStaff && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                        <HardDrive className="w-4 h-4" />
                        Ready-to-Print Sheet &amp; Raw Photo (Google Drive + Local)
                      </span>
                      <button
                        type="button"
                        disabled={syncingId === selected.id}
                        onClick={() => handleSyncDrive(selected.id)}
                        className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center gap-1"
                      >
                        {syncingId === selected.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3 h-3" />
                        )}
                        <span>Sync to Drive</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selected.driveOrderFolderUrl && (
                        <a
                          href={selected.driveOrderFolderUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open Drive Folder
                        </a>
                      )}
                      {selected.driveReadyToPrintUrl && (
                        <a
                          href={selected.driveReadyToPrintUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Drive Print PNG
                        </a>
                      )}
                      {selected.driveRawPhotoUrl && (
                        <a
                          href={selected.driveRawPhotoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Drive Raw Photo
                        </a>
                      )}
                      {selected.readyToPrintUrl && (
                        <a
                          href={selected.readyToPrintUrl}
                          download={`${selected.id}_READY_TO_PRINT.png`}
                          className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Download Print PNG
                        </a>
                      )}
                      {selected.rawPhotoUrl && (
                        <a
                          href={selected.rawPhotoUrl}
                          download={`${selected.id}_RAW_PHOTO`}
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Download Raw Photo
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Visual Sheet Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      Ready-to-Print Sheet ({selected.size}&quot;)
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selected.readyToPrintUrl || selected.rawPhotoUrl}
                      alt="Ready to print"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      Customer Raw Photo
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selected.rawPhotoUrl}
                      alt="Raw upload"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 object-cover max-h-56"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center rounded-3xl bg-slate-900 border border-slate-800 text-slate-500">
                Select an order to inspect.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
