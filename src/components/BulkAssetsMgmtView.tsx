'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  AuthUser,
  CalendarBaseDesign,
  CalendarSize,
  CalendarTemplate,
  CALENDAR_SIZE_SPECS,
  StoreSettings,
} from '@/types';
import {
  Upload,
  Trash2,
  CheckCircle2,
  Image as ImageIcon,
  Calendar,
  Sliders,
  Loader2,
  HardDrive,
  Eye,
  EyeOff,
} from 'lucide-react';

interface Props {
  user: AuthUser;
}

interface PendingBaseItem {
  tempId: string;
  name: string;
  imageUrl: string;
  price8x6: number;
  price8x4: number;
}

interface PendingTemplateItem {
  tempId: string;
  name: string;
  overlayImageUrl: string;
  size: CalendarSize;
}

export const BulkAssetsMgmtView: React.FC<Props> = ({ user }) => {
  const isAdminOrSuper = user.role === 'admin' || user.role === 'superadmin';
  const [tab, setTab] = useState<'bases' | 'templates' | 'settings'>('bases');
  const [baseDesigns, setBaseDesigns] = useState<CalendarBaseDesign[]>([]);
  const [templates, setTemplates] = useState<CalendarTemplate[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    storeName: 'Sudigali Calendar Studio',
    upiId: 'sudigali@upi',
    storeAddress: 'Sudigali Print Hub',
    googleDriveFolderId: '',
  });
  const [driveConfigured, setDriveConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Bulk Base Designs Queue
  const [pendingBases, setPendingBases] = useState<PendingBaseItem[]>([]);
  const [defaultPrice8x6, setDefaultPrice8x6] = useState(349);
  const [defaultPrice8x4, setDefaultPrice8x4] = useState(279);

  // Bulk Calendar Templates Queue
  const [tplSize, setTplSize] = useState<CalendarSize>('8x6');
  const [pendingTemplates, setPendingTemplates] = useState<PendingTemplateItem[]>([]);
  const [photoX, setPhotoX] = useState(6);
  const [photoY, setPhotoY] = useState(12);
  const [photoW, setPhotoW] = useState(40);
  const [photoH, setPhotoH] = useState(68);
  const [textEnabled, setTextEnabled] = useState(true);
  const [textX, setTextX] = useState(26);
  const [textY, setTextY] = useState(88);
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [tplFilter, setTplFilter] = useState<'ALL' | CalendarSize>('ALL');

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/assets?all=true');
      const data = await res.json();
      if (data.baseDesigns) setBaseDesigns(data.baseDesigns);
      if (data.calendarTemplates) setTemplates(data.calendarTemplates);
      if (data.settings) setSettings(data.settings);
      setDriveConfigured(Boolean(data.driveConfigured));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const stripExt = (name: string) =>
    name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();

  // BULK MULTI-FILE UPLOAD FOR BASE DESIGNS
  const handleBulkBaseFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && Array.isArray(data.files)) {
        const added: PendingBaseItem[] = data.files.map(
          (f: { url: string; originalName: string }, i: number) => ({
            tempId: `pbase_${Date.now()}_${i}`,
            name: stripExt(f.originalName) || `Base Design ${i + 1}`,
            imageUrl: f.url,
            price8x6: defaultPrice8x6,
            price8x4: defaultPrice8x4,
          })
        );
        setPendingBases((prev) => [...prev, ...added]);
      } else {
        alert(data.error || 'Bulk upload failed');
      }
    } finally {
      setUploading(false);
    }
  };

  const handlePublishPendingBases = async () => {
    if (pendingBases.length === 0) return;
    setSaving(true);
    try {
      const items: CalendarBaseDesign[] = pendingBases.map((b, idx) => ({
        id: `base_${Date.now()}_${idx}`,
        name: b.name.trim() || `Base Design ${idx + 1}`,
        imageUrl: b.imageUrl,
        price8x6: Number(b.price8x6) || 349,
        price8x4: Number(b.price8x4) || 279,
        isActive: true,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
      }));
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_bases', items }),
      });
      if (res.ok) {
        setPendingBases([]);
        await fetchAssets();
      }
    } finally {
      setSaving(false);
    }
  };

  // BULK MULTI-FILE UPLOAD FOR CALENDAR TEMPLATES
  const handleBulkTemplateFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && Array.isArray(data.files)) {
        const added: PendingTemplateItem[] = data.files.map(
          (f: { url: string; originalName: string }, i: number) => ({
            tempId: `ptpl_${Date.now()}_${i}`,
            name: `${stripExt(f.originalName) || `Template ${i + 1}`} (${tplSize})`,
            overlayImageUrl: f.url,
            size: tplSize,
          })
        );
        setPendingTemplates((prev) => [...prev, ...added]);
      } else {
        alert(data.error || 'Bulk upload failed');
      }
    } finally {
      setUploading(false);
    }
  };

  const handlePublishPendingTemplates = async () => {
    if (pendingTemplates.length === 0) return;
    setSaving(true);
    try {
      const items: CalendarTemplate[] = pendingTemplates.map((t, idx) => ({
        id: `tpl_${Date.now()}_${idx}`,
        name: t.name.trim() || `Calendar Template ${idx + 1}`,
        size: t.size,
        overlayImageUrl: t.overlayImageUrl,
        photoSlot: { x: photoX, y: photoY, width: photoW, height: photoH },
        textSlot: {
          enabled: textEnabled,
          x: textX,
          y: textY,
          defaultColor: textColor,
          fontSize: 16,
        },
        isActive: true,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
      }));
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_templates', items }),
      });
      if (res.ok) {
        setPendingTemplates([]);
        await fetchAssets();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_settings', settings }),
      });
      const data = await res.json();
      if (res.ok) {
        setDriveConfigured(Boolean(data.driveConfigured));
        alert('Store & Google Drive settings saved!');
      }
    } finally {
      setSaving(false);
    }
  };

  const filteredTemplates = templates.filter((t) =>
    tplFilter === 'ALL' ? true : t.size === tplFilter
  );

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider">
            Bulk Asset Studio · {user.role.toUpperCase()}
          </span>
          <h2 className="text-2xl font-black text-white mt-1">
            Bulk Base Designs &amp; Calendar Templates
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Select multiple images at once to bulk-upload plain base designs or 8×6 / 8×4 calendar overlays.
          </p>
        </div>

        <div className="flex bg-slate-900 p-1 rounded-2xl border border-slate-800 text-xs flex-wrap">
          <button
            type="button"
            onClick={() => setTab('bases')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
              tab === 'bases' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>Base Designs ({baseDesigns.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
              tab === 'templates' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Calendar Templates ({templates.length})</span>
          </button>
          {isAdminOrSuper && (
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
                tab === 'settings' ? 'bg-rose-600 text-white' : 'text-slate-400'
              }`}
            >
              <HardDrive className="w-4 h-4" />
              <span>Drive &amp; Store UPI</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading studio assets...</div>
      ) : tab === 'bases' ? (
        <div className="space-y-6 text-xs">
          {/* Bulk Dropzone */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-white">
                  Bulk Upload Plain Base Designs
                </h3>
                <p className="text-slate-400">
                  Select 1 or 50+ plain background files simultaneously; names auto-fill from filenames.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-slate-400">
                  Default 8×6 ₹
                  <input
                    type="number"
                    value={defaultPrice8x6}
                    onChange={(e) => setDefaultPrice8x6(Number(e.target.value))}
                    className="ml-1.5 w-20 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-white"
                  />
                </label>
                <label className="text-slate-400">
                  Default 8×4 ₹
                  <input
                    type="number"
                    value={defaultPrice8x4}
                    onChange={(e) => setDefaultPrice8x4(Number(e.target.value))}
                    className="ml-1.5 w-20 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-white"
                  />
                </label>
              </div>
            </div>

            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-slate-700 hover:border-rose-500 rounded-2xl p-6 text-center bg-slate-950 transition">
                {uploading ? (
                  <Loader2 className="w-7 h-7 animate-spin text-rose-500 mx-auto mb-2" />
                ) : (
                  <Upload className="w-7 h-7 text-rose-500 mx-auto mb-2" />
                )}
                <p className="font-black text-white text-sm">
                  {uploading
                    ? 'Uploading selected images...'
                    : 'Click to Select Multiple Plain Base Designs (PNG / JPG / WEBP)'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Supports multi-file selection
                </p>
              </div>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => handleBulkBaseFiles(e.target.files)}
              />
            </label>

            {pendingBases.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300">
                    Ready to Publish ({pendingBases.length} queued)
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handlePublishPendingBases}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Publish All {pendingBases.length} Base Designs</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {pendingBases.map((item, idx) => (
                    <div
                      key={item.tempId}
                      className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-28 object-cover rounded-xl"
                      />
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => {
                          const next = [...pendingBases];
                          next[idx] = { ...item, name: e.target.value };
                          setPendingBases(next);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white font-bold"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          value={item.price8x6}
                          onChange={(e) => {
                            const next = [...pendingBases];
                            next[idx] = { ...item, price8x6: Number(e.target.value) };
                            setPendingBases(next);
                          }}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-emerald-400"
                        />
                        <input
                          type="number"
                          value={item.price8x4}
                          onChange={(e) => {
                            const next = [...pendingBases];
                            next[idx] = { ...item, price8x4: Number(e.target.value) };
                            setPendingBases(next);
                          }}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-sky-400"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Published Base Designs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {baseDesigns.map((b) => (
              <div
                key={b.id}
                className={`p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 ${
                  b.isActive !== false ? '' : 'opacity-50'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.imageUrl}
                  alt={b.name}
                  className="w-full aspect-[4/3] object-cover rounded-xl bg-slate-950"
                />
                <p className="font-bold text-white truncate">{b.name}</p>
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-400">8×6: ₹{b.price8x6}</span>
                  <span className="text-sky-400">8×4: ₹{b.price8x4}</span>
                </div>
                <div className="flex gap-2 pt-1 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/assets', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          action: 'save_bases',
                          items: [{ ...b, isActive: !b.isActive }],
                        }),
                      });
                      fetchAssets();
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center gap-1"
                  >
                    {b.isActive !== false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{b.isActive !== false ? 'Hide' : 'Show'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/assets?kind=base&id=${encodeURIComponent(b.id)}`, {
                        method: 'DELETE',
                      });
                      fetchAssets();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-950 text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'templates' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          {/* Bulk Upload + Shared Slot Adjuster */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 h-fit">
            <h3 className="text-sm font-black text-white">
              Bulk Upload {tplSize}&quot; Calendar Templates
            </h3>

            <div className="grid grid-cols-2 gap-2">
              {(['8x6', '8x4'] as CalendarSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTplSize(sz)}
                  className={`p-3 rounded-xl border text-left ${
                    tplSize === sz
                      ? 'bg-rose-600/20 border-rose-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <p className="font-black">{CALENDAR_SIZE_SPECS[sz].label}</p>
                  <p className="text-[10px] opacity-75">
                    {CALENDAR_SIZE_SPECS[sz].printWidthPx}×{CALENDAR_SIZE_SPECS[sz].printHeightPx} px
                  </p>
                </button>
              ))}
            </div>

            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-slate-700 hover:border-rose-500 rounded-2xl p-5 text-center bg-slate-950">
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-rose-500 mx-auto mb-1" />
                ) : (
                  <Upload className="w-6 h-6 text-rose-500 mx-auto mb-1" />
                )}
                <p className="font-bold text-white">
                  Select Multiple {tplSize}&quot; Calendar Templates
                </p>
              </div>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => handleBulkTemplateFiles(e.target.files)}
              />
            </label>

            {/* Live Slot Guide Preview */}
            <div className="space-y-2">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                Photo Box &amp; Text Placement for Uploaded Batch
              </span>
              <div
                className="relative w-full rounded-xl overflow-hidden bg-slate-800 border border-slate-700"
                style={{ aspectRatio: CALENDAR_SIZE_SPECS[tplSize].aspectRatio }}
              >
                {pendingTemplates[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pendingTemplates[0].overlayImageUrl}
                    alt="Preview"
                    className="absolute inset-0 w-full h-full object-fill"
                  />
                )}
                <div
                  className="absolute border-2 border-dashed border-rose-400 bg-rose-500/20 flex items-center justify-center font-black text-[10px] text-white"
                  style={{
                    left: `${photoX}%`,
                    top: `${photoY}%`,
                    width: `${photoW}%`,
                    height: `${photoH}%`,
                  }}
                >
                  PHOTO SLOT
                </div>
                {textEnabled && (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 bg-black/60 rounded font-bold"
                    style={{ left: `${textX}%`, top: `${textY}%`, color: textColor }}
                  >
                    Custom Text
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <label>
                  Photo X: {photoX}%
                  <input type="range" min={0} max={80} value={photoX} onChange={(e) => setPhotoX(Number(e.target.value))} className="w-full accent-rose-500" />
                </label>
                <label>
                  Photo Y: {photoY}%
                  <input type="range" min={0} max={80} value={photoY} onChange={(e) => setPhotoY(Number(e.target.value))} className="w-full accent-rose-500" />
                </label>
                <label>
                  Width: {photoW}%
                  <input type="range" min={15} max={95} value={photoW} onChange={(e) => setPhotoW(Number(e.target.value))} className="w-full accent-rose-500" />
                </label>
                <label>
                  Height: {photoH}%
                  <input type="range" min={15} max={95} value={photoH} onChange={(e) => setPhotoH(Number(e.target.value))} className="w-full accent-rose-500" />
                </label>
                <label className="col-span-2 flex items-center justify-between pt-1">
                  <span>Enable Optional Text ({textX}%, {textY}%)</span>
                  <input type="checkbox" checked={textEnabled} onChange={(e) => setTextEnabled(e.target.checked)} className="accent-rose-500" />
                </label>
                {textEnabled && (
                  <>
                    <label>
                      Text X
                      <input type="range" min={5} max={95} value={textX} onChange={(e) => setTextX(Number(e.target.value))} className="w-full accent-amber-500" />
                    </label>
                    <label>
                      Text Y
                      <input type="range" min={5} max={95} value={textY} onChange={(e) => setTextY(Number(e.target.value))} className="w-full accent-amber-500" />
                    </label>
                    <label className="col-span-2 flex items-center gap-2">
                      <span>Default Color:</span>
                      <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
                    </label>
                  </>
                )}
              </div>
            </div>

            {pendingTemplates.length > 0 && (
              <div className="space-y-2">
                <p className="font-bold text-amber-300">
                  Queued Templates ({pendingTemplates.length})
                </p>
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {pendingTemplates.map((t, idx) => (
                    <div key={t.tempId} className="flex items-center gap-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={t.overlayImageUrl} alt="" className="w-12 h-9 object-cover rounded" />
                      <input
                        type="text"
                        value={t.name}
                        onChange={(e) => {
                          const next = [...pendingTemplates];
                          next[idx] = { ...t, name: e.target.value };
                          setPendingTemplates(next);
                        }}
                        className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-800 text-white"
                      />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handlePublishPendingTemplates}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black"
                >
                  Publish All {pendingTemplates.length} Templates
                </button>
              </div>
            )}
          </div>

          {/* Published Templates Grid */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex gap-2">
              {(['ALL', '8x6', '8x4'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTplFilter(sz)}
                  className={`px-3 py-1.5 rounded-xl font-bold ${
                    tplFilter === sz ? 'bg-rose-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  {sz === 'ALL' ? 'All Sizes' : CALENDAR_SIZE_SPECS[sz].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredTemplates.map((tpl) => (
                <div key={tpl.id} className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
                  <div
                    className="relative w-full rounded-xl overflow-hidden bg-slate-800"
                    style={{ aspectRatio: CALENDAR_SIZE_SPECS[tpl.size].aspectRatio }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tpl.overlayImageUrl} alt={tpl.name} className="w-full h-full object-fill" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-950/90 text-amber-400">
                      {tpl.size} in
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white truncate">{tpl.name}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/assets?kind=template&id=${encodeURIComponent(tpl.id)}`, {
                          method: 'DELETE',
                        });
                        fetchAssets();
                      }}
                      className="p-1.5 rounded-lg bg-rose-950 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* SETTINGS TAB (GOOGLE DRIVE + STORE UPI) */
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-white">
              Google Drive Print Sync &amp; Store UPI Settings
            </h3>
            <span
              className={`px-3 py-1 rounded-full font-bold text-[10px] ${
                driveConfigured
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                  : 'bg-amber-950 text-amber-300 border border-amber-700'
              }`}
            >
              {driveConfigured ? 'Google Drive Connected ✓' : 'Drive Credentials Needed in .env'}
            </span>
          </div>

          <div>
            <label className="font-bold text-slate-300 block mb-1">Store Name</label>
            <input
              type="text"
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          <div>
            <label className="font-bold text-slate-300 block mb-1">
              PhonePe / GPay UPI ID (shown to customers at checkout)
            </label>
            <input
              type="text"
              value={settings.upiId}
              onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
            />
          </div>

          <div>
            <label className="font-bold text-slate-300 block mb-1">Store Pickup Address</label>
            <input
              type="text"
              value={settings.storeAddress}
              onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          <div>
            <label className="font-bold text-slate-300 block mb-1">
              Google Drive Root Folder ID (Service Account must have Editor access)
            </label>
            <input
              type="text"
              value={settings.googleDriveFolderId || ''}
              onChange={(e) =>
                setSettings({ ...settings, googleDriveFolderId: e.target.value })
              }
              placeholder="e.g. 1AbCdeFgHijKlMnOpQrStUvWxYz"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black"
          >
            {saving ? 'Saving...' : 'Save Store & Drive Settings'}
          </button>
        </form>
      )}
    </div>
  );
};
