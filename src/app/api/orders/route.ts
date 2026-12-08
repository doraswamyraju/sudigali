import { NextRequest, NextResponse } from 'next/server';
import {
  getAllOrders,
  getStoreSettings,
  insertOrder,
  updateOrder,
} from '@/lib/sudigaliService';
import { syncOrderAssetsToGoogleDrive } from '@/lib/googleDrive';
import { OrderRecord, OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const role = searchParams.get('role');
    const email = searchParams.get('email');

    let orders = getAllOrders();
    if (role === 'customer' && email) {
      orders = orders.filter(
        (o) => o.customerEmail.toLowerCase() === email.trim().toLowerCase()
      );
    }

    return NextResponse.json({ orders });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load orders' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = `SUD-2027-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    const settings = getStoreSettings();

    // Upload raw customer photo + final 300-DPI ready-to-print sheet to Google Drive
    const driveRes = await syncOrderAssetsToGoogleDrive({
      orderId,
      customerName: body.customerName || 'Customer',
      size: body.size || '8x6',
      rawPhotoUrl: body.rawPhotoUrl || '',
      readyToPrintUrl: body.readyToPrintUrl || '',
      overrideFolderId: settings.googleDriveFolderId,
    });

    const newOrder: OrderRecord = {
      id: orderId,
      createdAt: now,
      customerId: body.customerId || '',
      customerName: body.customerName,
      customerEmail: body.customerEmail || '',
      customerPhone: body.customerPhone,
      fulfillmentMethod: body.fulfillmentMethod === 'delivery' ? 'delivery' : 'pickup',
      shippingAddress: body.shippingAddress || {
        street: 'Store Pickup',
        city: 'Store Counter',
        state: '-',
        pincode: '-',
      },
      paymentMethod: 'phonepe_gpay_upi',
      paymentScreenshotUrl: body.paymentScreenshotUrl || '',
      quantity: Number(body.quantity) || 1,
      unitPrice: Number(body.unitPrice) || 0,
      totalAmount: Number(body.totalAmount) || 0,
      status: 'Pending Payment',
      statusHistory: [
        {
          status: 'Pending Payment',
          timestamp: now,
          note: `5-Step ${body.size || '8x6'} order placed (${
            body.fulfillmentMethod === 'delivery' ? 'Delivery' : 'Store Pickup'
          }).`,
        },
      ],
      baseDesignId: body.baseDesignId,
      baseDesignName: body.baseDesignName,
      baseDesignImageUrl: body.baseDesignImageUrl,
      size: body.size || '8x6',
      calendarTemplateId: body.calendarTemplateId,
      calendarTemplateName: body.calendarTemplateName,
      calendarTemplateImageUrl: body.calendarTemplateImageUrl,
      frameShapeId: body.frameShapeId || 'rounded',
      frameShapeName: body.frameShapeName || 'Soft Rounded',
      customText: body.customText,
      textStyle: body.textStyle,
      rawPhotoUrl: body.rawPhotoUrl || '',
      readyToPrintUrl: body.readyToPrintUrl || '',
      driveOrderFolderId: driveRes.folderId,
      driveOrderFolderUrl: driveRes.folderUrl,
      driveRawPhotoFileId: driveRes.rawFileId,
      driveRawPhotoUrl: driveRes.rawFileUrl,
      driveReadyToPrintFileId: driveRes.printFileId,
      driveReadyToPrintUrl: driveRes.printFileUrl,
    };

    insertOrder(newOrder);
    return NextResponse.json(
      { success: true, order: newOrder, driveSync: driveRes },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Order creation failed' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, action, status, courierName, trackingNumber, trackingUrl } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'orderId required' }, { status: 400 });
    }

    if (action === 'sync_drive') {
      const existing = getAllOrders().find((o) => o.id === orderId);
      if (!existing) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      const settings = getStoreSettings();
      const driveRes = await syncOrderAssetsToGoogleDrive({
        orderId: existing.id,
        customerName: existing.customerName,
        size: existing.size,
        rawPhotoUrl: existing.rawPhotoUrl,
        readyToPrintUrl: existing.readyToPrintUrl,
        overrideFolderId: settings.googleDriveFolderId,
      });

      const updated = updateOrder(orderId, (o) => ({
        ...o,
        driveOrderFolderId: driveRes.folderId || o.driveOrderFolderId,
        driveOrderFolderUrl: driveRes.folderUrl || o.driveOrderFolderUrl,
        driveRawPhotoFileId: driveRes.rawFileId || o.driveRawPhotoFileId,
        driveRawPhotoUrl: driveRes.rawFileUrl || o.driveRawPhotoUrl,
        driveReadyToPrintFileId: driveRes.printFileId || o.driveReadyToPrintFileId,
        driveReadyToPrintUrl: driveRes.printFileUrl || o.driveReadyToPrintUrl,
      }));
      return NextResponse.json({ success: true, order: updated, driveSync: driveRes });
    }

    const updated = updateOrder(orderId, (o) => {
      const nextStatus = (status || o.status) as OrderStatus;
      return {
        ...o,
        status: nextStatus,
        courierName: courierName || o.courierName,
        trackingNumber: trackingNumber || o.trackingNumber,
        trackingUrl: trackingUrl || o.trackingUrl,
        statusHistory: [
          ...o.statusHistory,
          {
            status: nextStatus,
            timestamp: new Date().toISOString(),
            note: courierName
              ? `Updated to ${nextStatus} (${courierName} · ${trackingNumber || ''})`
              : `Status updated to ${nextStatus}`,
          },
        ],
      };
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Order update failed' },
      { status: 400 }
    );
  }
}
