import { NextRequest, NextResponse } from 'next/server';
import {
  deleteBaseDesign,
  deleteCalendarTemplate,
  getBaseDesigns,
  getCalendarTemplates,
  getStoreSettings,
  saveBaseDesignsBulk,
  saveCalendarTemplatesBulk,
  saveStoreSettings,
} from '@/lib/sudigaliService';
import { isGoogleDriveConfigured } from '@/lib/googleDrive';
import { CalendarBaseDesign, CalendarTemplate, StoreSettings } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeInactive = searchParams.get('all') === 'true';
    const settings = getStoreSettings();

    return NextResponse.json({
      baseDesigns: getBaseDesigns(includeInactive),
      calendarTemplates: getCalendarTemplates(includeInactive),
      settings,
      driveConfigured: isGoogleDriveConfigured(settings.googleDriveFolderId),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load assets' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'save_bases') {
      const items = (body.items || (body.baseDesign ? [body.baseDesign] : [])) as CalendarBaseDesign[];
      if (items.length === 0) {
        return NextResponse.json({ error: 'No base designs provided' }, { status: 400 });
      }
      const now = new Date().toISOString();
      const normalized = items.map((b, idx) => ({
        ...b,
        id: b.id || `base_${Date.now()}_${idx}`,
        price8x6: Number(b.price8x6) || 349,
        price8x4: Number(b.price8x4) || 279,
        isActive: b.isActive !== false,
        createdAt: b.createdAt || now,
      }));
      const baseDesigns = saveBaseDesignsBulk(normalized);
      return NextResponse.json({ success: true, count: normalized.length, baseDesigns }, { status: 201 });
    }

    if (action === 'save_templates') {
      const items = (body.items || (body.calendarTemplate ? [body.calendarTemplate] : [])) as CalendarTemplate[];
      if (items.length === 0) {
        return NextResponse.json({ error: 'No calendar templates provided' }, { status: 400 });
      }
      const now = new Date().toISOString();
      const normalized = items.map((t, idx) => ({
        ...t,
        id: t.id || `tpl_${Date.now()}_${idx}`,
        photoSlot: t.photoSlot || { x: 6, y: 12, width: 40, height: 68 },
        textSlot: t.textSlot || {
          enabled: true,
          x: 26,
          y: 88,
          defaultColor: '#FFFFFF',
          fontSize: 16,
        },
        isActive: t.isActive !== false,
        createdAt: t.createdAt || now,
      }));
      const calendarTemplates = saveCalendarTemplatesBulk(normalized);
      return NextResponse.json({ success: true, count: normalized.length, calendarTemplates }, { status: 201 });
    }

    if (action === 'save_settings') {
      const settings = saveStoreSettings(body.settings as StoreSettings);
      return NextResponse.json({
        success: true,
        settings,
        driveConfigured: isGoogleDriveConfigured(settings.googleDriveFolderId),
      });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save assets' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const kind = searchParams.get('kind');
    const id = searchParams.get('id');
    if (!kind || !id) {
      return NextResponse.json({ error: 'kind and id are required' }, { status: 400 });
    }
    if (kind === 'base') deleteBaseDesign(id);
    else if (kind === 'template') deleteCalendarTemplate(id);
    else return NextResponse.json({ error: 'Invalid kind' }, { status: 400 });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Delete failed' },
      { status: 500 }
    );
  }
}
