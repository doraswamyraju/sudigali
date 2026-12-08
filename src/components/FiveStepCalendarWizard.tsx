'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  AuthUser,
  CalendarBaseDesign,
  CalendarSize,
  CalendarTemplate,
  CALENDAR_SIZE_SPECS,
  FRAME_SHAPES,
  FrameShapeId,
  StoreSettings,
} from '@/types';
import { generatePrintReadySheetBlob } from '@/lib/compositor';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Upload,
  Sparkles,
  Store,
  Truck,
  Smartphone,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Loader2,
  Image as ImageIcon,
  Ruler,
  Calendar,
  Shapes,
  ShoppingBag,
} from 'lucide-react';

interface Props {
  user: AuthUser;
  onOrderPlaced: () => void;
}

const FONT_OPTIONS = [
  { id: 'sans-serif', label: 'Modern Sans' },
  { id: 'Georgia, serif', label: 'Luxury Serif' },
  { id: 'cursive', label: 'Calligraphy' },
  { id: 'monospace', label: 'Typewriter' },
];

const COLOR_SWATCHES = ['#FFFFFF', '#0F172A', '#F43F5E', '#FBBF24', '#38BDF8', '#10B981'];

export const FiveStepCalendarWizard: React.FC<Props> = ({ user, onOrderPlaced }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [bases, setBases] = useState<CalendarBaseDesign[]>([]);
  const [templates, setTemplates] = useState<CalendarTemplate[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // 5 Step Selections
  const [selectedBaseId, setSelectedBaseId] = useState('');
  const [selectedSize, setSelectedSize] = useState<CalendarSize | null>(null);
  const [selectedTplId, setSelectedTplId] = useState('');
  const [selectedFrameId, setSelectedFrameId] = useState<FrameShapeId>('rounded');

  // Step 5 Customer Customizations & Checkout
  const [rawPhotoUrl, setRawPhotoUrl] = useState('');
  const [photoScale, setPhotoScale] = useState(1);
  const [photoOffsetX, setPhotoOffsetX] = useState(0);
  const [photoOffsetY, setPhotoOffsetY] = useState(0);
  const [customText, setCustomText] = useState('');
  const [fontFamily, setFontFamily] = useState('sans-serif');
  const [fontColor, setFontColor] = useState('#FFFFFF');
  const [fontSizeDelta, setFontSizeDelta] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [customerPhone, setCustomerPhone] = useState(user.phone || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingPayment, setUploadingPayment] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/assets')
      .then((r) => r.json())
      .then((d) => {
        if (d.baseDesigns) setBases(d.baseDesigns);
        if (d.calendarTemplates) setTemplates(d.calendarTemplates);
        if (d.settings) setSettings(d.settings);
      })
      .finally(() => setLoading(false));
  }, []);

  const selectedBase = useMemo(
    () => bases.find((b) => b.id === selectedBaseId) || null,
    [bases, selectedBaseId]
  );

  const sizeTemplates = useMemo(
    () => (selectedSize ? templates.filter((t) => t.size === selectedSize) : []),
    [templates, selectedSize]
  );

  const selectedTemplate = useMemo(
    () => sizeTemplates.find((t) => t.id === selectedTplId) || null,
    [sizeTemplates, selectedTplId]
  );

  const selectedFrame = useMemo(
    () => FRAME_SHAPES.find((f) => f.id === selectedFrameId) || FRAME_SHAPES[0],
    [selectedFrameId]
  );

  const unitPrice = useMemo(() => {
    if (!selectedBase || !selectedSize) return 0;
    return selectedSize === '8x6' ? selectedBase.price8x6 : selectedBase.price8x4;
  }, [selectedBase, selectedSize]);

  const totalAmount = unitPrice * Math.max(1, quantity);

  const uploadSingle = async (
    file: File,
    setBusy: (v: boolean) => void,
    onDone: (url: string) => void
  ) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) onDone(data.url);
      else alert(data.error || 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBase || !selectedSize || !selectedTemplate) return;
    if (!rawPhotoUrl) {
      alert('Please upload your photo first.');
      return;
    }
    if (fulfillment === 'delivery' && (!street.trim() || !city.trim() || !pincode.trim())) {
      alert('Please enter your delivery address.');
      return;
    }
    if (!paymentScreenshotUrl) {
      alert('Please upload your PhonePe / GPay payment screenshot.');
      return;
    }

    setSubmitting(true);
    try {
      let readyToPrintUrl = rawPhotoUrl;
      const printBlob = await generatePrintReadySheetBlob({
        baseDesign: selectedBase,
        size: selectedSize,
        template: selectedTemplate,
        frameShapeId: selectedFrameId,
        rawPhotoUrl,
        photoTransform: { scale: photoScale, offsetX: photoOffsetX, offsetY: photoOffsetY },
        customText,
        textStyle: { fontFamily, fontColor, fontSizeDelta },
      });

      if (printBlob) {
        const fd = new FormData();
        fd.append('file', new File([printBlob], `print_${selectedSize}_${Date.now()}.png`, { type: 'image/png' }));
        const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (upRes.ok && upData.url) readyToPrintUrl = upData.url;
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: user.id,
          customerName: user.name,
          customerEmail: user.email,
          customerPhone: customerPhone.trim() || user.phone,
          fulfillmentMethod: fulfillment,
          shippingAddress:
            fulfillment === 'delivery'
              ? { street: street.trim(), city: city.trim(), state: stateName.trim() || 'India', pincode: pincode.trim() }
              : { street: 'Store Counter Pickup', city: 'Store Pickup', state: '-', pincode: '-' },
          paymentScreenshotUrl,
          quantity,
          unitPrice,
          totalAmount,
          baseDesignId: selectedBase.id,
          baseDesignName: selectedBase.name,
          baseDesignImageUrl: selectedBase.imageUrl,
          size: selectedSize,
          calendarTemplateId: selectedTemplate.id,
          calendarTemplateName: selectedTemplate.name,
          calendarTemplateImageUrl: selectedTemplate.overlayImageUrl,
          frameShapeId: selectedFrameId,
          frameShapeName: selectedFrame.name,
          customText: customText.trim() || undefined,
          textStyle: {
            fontFamily,
            fontColor,
            fontSize: (selectedTemplate.textSlot?.fontSize || 16) + fontSizeDelta,
          },
          rawPhotoUrl,
          readyToPrintUrl,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Order #${data.order.id} placed! Raw & ready-to-print files synced.`);
        onOrderPlaced();
      } else {
        alert(data.error || 'Failed to place order');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const canReach = (s: number) => {
    if (s === 1) return true;
    if (s === 2) return !!selectedBase;
    if (s === 3) return !!selectedBase && !!selectedSize;
    if (s === 4 || s === 5) return !!selectedBase && !!selectedSize && !!selectedTemplate;
    return false;
  };

  const stepsMeta = [
    { id: 1, label: 'Base Design', icon: ImageIcon },
    { id: 2, label: 'Size (8×6 / 8×4)', icon: Ruler },
    { id: 3, label: 'Calendar Template', icon: Calendar },
    { id: 4, label: 'Frame Shape', icon: Shapes },
    { id: 5, label: 'Photo, Text & Order', icon: ShoppingBag },
  ] as const;

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 text-[10px] font-bold uppercase tracking-wider">
            Sudigali 5-Step Calendar Studio
          </span>
          <h2 className="text-2xl font-black text-white mt-1">
            Customize Your Desk Calendar
          </h2>
        </div>

        {selectedBase && selectedSize && (
          <div className="px-4 py-2 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-3 text-xs">
            <span className="text-slate-400">Unit Price:</span>
            <span className="text-lg font-black text-emerald-400">₹{unitPrice}</span>
            <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-amber-300">
              {selectedSize}&quot;
            </span>
          </div>
        )}
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {stepsMeta.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const reachable = canReach(s.id);
          return (
            <button
              key={s.id}
              type="button"
              disabled={!reachable}
              onClick={() => reachable && setStep(s.id)}
              className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition ${
                active
                  ? 'bg-rose-600 border-rose-500 text-white shadow-lg'
                  : reachable
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                  : 'bg-slate-950 border-slate-900 text-slate-600 cursor-not-allowed'
              }`}
            >
              <div className="w-7 h-7 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] uppercase opacity-75 block">Step {s.id}</span>
                <span className="text-xs font-bold truncate block">{s.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading designs...</div>
      ) : step === 1 ? (
        /* STEP 1: PLAIN BASE DESIGN ONLY (NO PREVIEW) */
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div>
            <h3 className="text-lg font-black text-white">Step 1: Choose Plain Base Design</h3>
            <p className="text-xs text-slate-400">Select the plain backdrop board first.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {bases.map((base) => (
              <div
                key={base.id}
                onClick={() => {
                  setSelectedBaseId(base.id);
                  setStep(2);
                }}
                className={`cursor-pointer rounded-2xl overflow-hidden border bg-slate-950 transition ${
                  selectedBaseId === base.id
                    ? 'border-rose-500 ring-2 ring-rose-500/40'
                    : 'border-slate-800 hover:border-slate-600'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={base.imageUrl} alt={base.name} className="w-full aspect-[4/3] object-cover" />
                <div className="p-4 flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white">{base.name}</h4>
                  <span className="text-xs font-extrabold text-emerald-400">
                    From ₹{Math.min(base.price8x6, base.price8x4)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : step === 2 ? (
        /* STEP 2: SIZE SELECTION (8x6 OR 8x4) */
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-white">Step 2: Select Size</h3>
              <p className="text-xs text-slate-400">
                Base: <strong className="text-rose-400">{selectedBase?.name}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Change Base
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(['8x6', '8x4'] as CalendarSize[]).map((sz) => {
              const spec = CALENDAR_SIZE_SPECS[sz];
              const price = selectedBase
                ? sz === '8x6'
                  ? selectedBase.price8x6
                  : selectedBase.price8x4
                : 0;
              return (
                <div
                  key={sz}
                  onClick={() => {
                    setSelectedSize(sz);
                    if (!templates.some((t) => t.id === selectedTplId && t.size === sz)) {
                      setSelectedTplId('');
                    }
                    setStep(3);
                  }}
                  className={`cursor-pointer p-6 rounded-3xl border bg-slate-950 space-y-4 transition ${
                    selectedSize === sz
                      ? 'border-rose-500 ring-2 ring-rose-500/40'
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="h-40 flex items-center justify-center bg-slate-900/60 rounded-2xl p-4 border border-slate-800">
                    <div
                      className="h-full max-w-full rounded-xl overflow-hidden border-2 border-slate-600 relative"
                      style={{ aspectRatio: spec.aspectRatio }}
                    >
                      {selectedBase && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={selectedBase.imageUrl} alt="" className="w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <span className="px-3 py-1 rounded-full bg-slate-950/90 text-white font-mono text-xs font-black">
                          {spec.inches}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <h4 className="text-lg font-black text-white">{spec.label}</h4>
                      <p className="text-xs text-slate-400">{spec.description}</p>
                    </div>
                    <span className="text-2xl font-black text-emerald-400">₹{price}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* STEPS 3, 4 & 5: LIVE CALENDAR PREVIEW STUDIO */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 lg:sticky lg:top-6 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-rose-500" />
                {selectedTemplate
                  ? `Live ${CALENDAR_SIZE_SPECS[selectedSize!].label} Calendar Preview`
                  : `Pick a ${selectedSize}" Calendar Template to Preview`}
              </span>
              <span className="font-mono text-slate-400">{selectedSize}&quot;</span>
            </div>

            {selectedBase && selectedSize && (
              <div
                className="relative w-full rounded-2xl overflow-hidden shadow-2xl border border-slate-700 bg-slate-950 select-none"
                style={{ aspectRatio: CALENDAR_SIZE_SPECS[selectedSize].aspectRatio }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedBase.imageUrl}
                  alt={selectedBase.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />

                {!selectedTemplate ? (
                  <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center p-6 text-center">
                    <Calendar className="w-10 h-10 text-rose-500 mb-2" />
                    <p className="text-sm font-black text-white">
                      Select a {selectedSize}&quot; Calendar Template on the right
                    </p>
                  </div>
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedTemplate.overlayImageUrl}
                      alt={selectedTemplate.name}
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none z-10"
                    />

                    <div
                      className="absolute z-20 overflow-hidden transition-all"
                      style={{
                        left: `${selectedTemplate.photoSlot.x}%`,
                        top: `${selectedTemplate.photoSlot.y}%`,
                        width: `${selectedTemplate.photoSlot.width}%`,
                        height: `${selectedTemplate.photoSlot.height}%`,
                        clipPath: selectedFrame.clipPath,
                        borderRadius: selectedFrame.borderRadius,
                      }}
                    >
                      {rawPhotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={rawPhotoUrl}
                          alt="Customer"
                          className="w-full h-full object-cover pointer-events-none"
                          style={{
                            transform: `scale(${photoScale}) translate(${photoOffsetX}px, ${photoOffsetY}px)`,
                            transformOrigin: 'center center',
                          }}
                        />
                      ) : (
                        <div
                          onClick={() => step >= 4 && setStep(5)}
                          className="w-full h-full bg-rose-500/20 border-2 border-dashed border-rose-400 flex flex-col items-center justify-center p-2 text-center cursor-pointer"
                        >
                          <ImageIcon className="w-5 h-5 text-rose-200 mb-1" />
                          <span className="text-[10px] font-black text-white uppercase">
                            {selectedFrame.name}
                          </span>
                        </div>
                      )}
                    </div>

                    {selectedTemplate.textSlot?.enabled && customText.trim() && (
                      <div
                        className="absolute z-30 -translate-x-1/2 -translate-y-1/2 font-bold whitespace-nowrap pointer-events-none drop-shadow"
                        style={{
                          left: `${selectedTemplate.textSlot.x}%`,
                          top: `${selectedTemplate.textSlot.y}%`,
                          fontFamily,
                          color: fontColor,
                          fontSize: `${Math.max(11, (selectedTemplate.textSlot.fontSize || 16) + fontSizeDelta)}px`,
                        }}
                      >
                        {customText}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 text-xs">
            {step === 3 && (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">
                    Step 3: Select {selectedSize}&quot; Calendar Design
                  </h3>
                  <button type="button" onClick={() => setStep(2)} className="text-slate-400 hover:text-white flex items-center gap-1">
                    <ChevronLeft className="w-3.5 h-3.5" /> Size
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto">
                  {sizeTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      onClick={() => setSelectedTplId(tpl.id)}
                      className={`cursor-pointer p-3 rounded-2xl border bg-slate-950 space-y-2 ${
                        selectedTplId === tpl.id
                          ? 'border-rose-500 ring-2 ring-rose-500/40'
                          : 'border-slate-800'
                      }`}
                    >
                      <div
                        className="relative w-full rounded-xl overflow-hidden bg-slate-800"
                        style={{ aspectRatio: CALENDAR_SIZE_SPECS[tpl.size].aspectRatio }}
                      >
                        {selectedBase && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={selectedBase.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />
                        )}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={tpl.overlayImageUrl} alt={tpl.name} className="relative z-10 w-full h-full object-fill" />
                      </div>
                      <p className="font-bold text-white truncate">{tpl.name}</p>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={!selectedTemplate}
                  onClick={() => setStep(4)}
                  className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <span>Next: Choose Frame Shape</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {step === 4 && (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">
                    Step 4: Select Photo Frame Shape
                  </h3>
                  <button type="button" onClick={() => setStep(3)} className="text-slate-400 hover:text-white flex items-center gap-1">
                    <ChevronLeft className="w-3.5 h-3.5" /> Template
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {FRAME_SHAPES.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => setSelectedFrameId(shape.id)}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 bg-slate-950 ${
                        selectedFrameId === shape.id
                          ? 'border-rose-500 ring-2 ring-rose-500/40'
                          : 'border-slate-800'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center p-1.5 shrink-0">
                        <div
                          className="w-full h-full bg-gradient-to-tr from-rose-500 to-amber-400"
                          style={{ clipPath: shape.clipPath, borderRadius: shape.borderRadius }}
                        />
                      </div>
                      <span className="font-bold text-white truncate">{shape.name}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <span>Next: Upload Image, Text &amp; Order</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {step === 5 && (
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">
                    Step 5: Photo, Text &amp; Place Order
                  </h3>
                  <button type="button" onClick={() => setStep(4)} className="text-slate-400 hover:text-white flex items-center gap-1">
                    <ChevronLeft className="w-3.5 h-3.5" /> Shape
                  </button>
                </div>

                {/* Photo Upload */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <label className="block cursor-pointer">
                    <div className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2">
                      {uploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      <span>{rawPhotoUrl ? 'Replace Photo' : 'Upload Customer Photo *'}</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadSingle(f, setUploadingPhoto, setRawPhotoUrl);
                      }}
                    />
                  </label>

                  {rawPhotoUrl && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <button type="button" onClick={() => setPhotoScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))} className="px-2.5 py-1 rounded bg-slate-800 text-white">
                          <ZoomOut className="w-3 h-3 inline" /> -
                        </button>
                        <span className="font-mono text-sky-400 font-bold">{photoScale.toFixed(2)}x</span>
                        <button type="button" onClick={() => setPhotoScale((s) => Math.min(3.5, +(s + 0.15).toFixed(2)))} className="px-2.5 py-1 rounded bg-slate-800 text-white">
                          <ZoomIn className="w-3 h-3 inline" /> +
                        </button>
                        <button type="button" onClick={() => { setPhotoScale(1); setPhotoOffsetX(0); setPhotoOffsetY(0); }} className="px-2 py-1 rounded bg-slate-800 text-slate-300">
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                        <label>
                          Pan X
                          <input type="range" min={-80} max={80} value={photoOffsetX} onChange={(e) => setPhotoOffsetX(Number(e.target.value))} className="w-full accent-rose-500" />
                        </label>
                        <label>
                          Pan Y
                          <input type="range" min={-80} max={80} value={photoOffsetY} onChange={(e) => setPhotoOffsetY(Number(e.target.value))} className="w-full accent-rose-500" />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Optional Text */}
                {selectedTemplate?.textSlot?.enabled && (
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                    <input
                      type="text"
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder="Optional custom text / greeting..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />
                    {customText.trim() && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-1">
                          {FONT_OPTIONS.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setFontFamily(f.id)}
                              className={`px-2 py-1 rounded text-[10px] font-bold ${
                                fontFamily === f.id ? 'bg-rose-600 text-white' : 'bg-slate-900 text-slate-400'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-1">
                          {COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setFontColor(hex)}
                              className={`w-5 h-5 rounded-full border ${fontColor === hex ? 'ring-2 ring-sky-400' : 'border-slate-600'}`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                          <button type="button" onClick={() => setFontSizeDelta((d) => d - 2)} className="px-1.5 rounded bg-slate-800 font-bold">A-</button>
                          <button type="button" onClick={() => setFontSizeDelta((d) => d + 2)} className="px-1.5 rounded bg-slate-800 font-bold">A+</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Quantity & Phone */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Quantity</span>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="w-7 h-7 rounded bg-slate-800 font-bold">-</button>
                      <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} className="w-12 text-center py-1 rounded bg-slate-900 border border-slate-800 font-bold" />
                      <button type="button" onClick={() => setQuantity((q) => q + 1)} className="w-7 h-7 rounded bg-slate-800 font-bold">+</button>
                    </div>
                  </div>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Contact Phone *"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono"
                  />
                </div>

                {/* Pickup vs Delivery */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFulfillment('pickup')}
                      className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                        fulfillment === 'pickup' ? 'bg-rose-600/20 border-rose-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Store className="w-4 h-4 text-rose-400" />
                      <span className="font-bold">Store Pickup</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillment('delivery')}
                      className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                        fulfillment === 'delivery' ? 'bg-rose-600/20 border-rose-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Truck className="w-4 h-4 text-sky-400" />
                      <span className="font-bold">Delivery</span>
                    </button>
                  </div>

                  {fulfillment === 'pickup' && settings?.storeAddress && (
                    <p className="text-[11px] text-slate-400">
                      Pickup at: <strong className="text-slate-200">{settings.storeAddress}</strong>
                    </p>
                  )}

                  {fulfillment === 'delivery' && (
                    <div className="space-y-2">
                      <input type="text" required value={street} onChange={(e) => setStreet(e.target.value)} placeholder="House / Street Address *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                      <div className="grid grid-cols-3 gap-2">
                        <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City *" className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                        <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State" className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                        <input type="text" required value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="Pincode *" className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white" />
                      </div>
                    </div>
                  )}
                </div>

                {/* PhonePe / GPay UPI Proof */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-amber-400" />
                      PhonePe / GPay Screenshot *
                    </span>
                    <span className="text-sm font-black text-emerald-400">₹{totalAmount}</span>
                  </div>
                  {settings?.upiId && (
                    <p className="text-[11px] text-slate-400">
                      UPI ID: <strong className="font-mono text-amber-300">{settings.upiId}</strong>
                    </p>
                  )}
                  <label className="block cursor-pointer">
                    <div className="border-2 border-dashed border-slate-700 hover:border-amber-500 rounded-xl p-3 text-center bg-slate-900">
                      {paymentScreenshotUrl ? (
                        <span className="text-emerald-400 font-bold">
                          Payment Screenshot Attached ✓
                        </span>
                      ) : (
                        <span className="text-amber-300 font-bold">
                          {uploadingPayment ? 'Uploading...' : 'Upload PhonePe / GPay Screenshot'}
                        </span>
                      )}
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadSingle(f, setUploadingPayment, setPaymentScreenshotUrl);
                      }}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting || uploadingPhoto || uploadingPayment}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Place Order · ₹{totalAmount}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
