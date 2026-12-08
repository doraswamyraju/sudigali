export type UserRole = 'superadmin' | 'admin' | 'employee' | 'customer';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone: string; // Empty string until completed on first Google login
  role: UserRole;
  authProvider: 'google' | 'credentials';
  picture?: string;
  password?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AuthUser = Omit<UserRecord, 'password'>;

export type CalendarSize = '8x6' | '8x4';

export type FrameShapeId =
  | 'rect'
  | 'rounded'
  | 'circle'
  | 'oval'
  | 'arch'
  | 'hexagon'
  | 'heart'
  | 'polaroid';

export interface FrameShapeDefinition {
  id: FrameShapeId;
  name: string;
  description: string;
  clipPath?: string;
  borderRadius?: string;
}

export interface CalendarBaseDesign {
  id: string;
  name: string;
  description?: string;
  imageUrl: string;
  price8x6: number;
  price8x4: number;
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface CalendarTemplate {
  id: string;
  name: string;
  size: CalendarSize;
  overlayImageUrl: string;
  photoSlot: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  textSlot: {
    enabled: boolean;
    x: number;
    y: number;
    defaultColor: string;
    fontSize: number;
  };
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  upiId: string;
  upiQrUrl?: string;
  storeAddress: string;
  googleDriveFolderId?: string;
}

export type OrderStatus =
  | 'Pending Payment'
  | 'Order Placed'
  | 'Artwork Approved'
  | 'In Printing'
  | 'Ready for Pickup'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  fulfillmentMethod: 'pickup' | 'delivery';
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  paymentMethod: 'phonepe_gpay_upi';
  paymentScreenshotUrl: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; timestamp: string; note?: string }[];
  baseDesignId: string;
  baseDesignName: string;
  baseDesignImageUrl: string;
  size: CalendarSize;
  calendarTemplateId: string;
  calendarTemplateName: string;
  calendarTemplateImageUrl: string;
  frameShapeId: FrameShapeId;
  frameShapeName: string;
  customText?: string;
  textStyle?: {
    fontFamily?: string;
    fontColor?: string;
    fontSize?: number;
  };
  rawPhotoUrl: string;
  readyToPrintUrl: string;
  driveOrderFolderId?: string;
  driveOrderFolderUrl?: string;
  driveRawPhotoFileId?: string;
  driveRawPhotoUrl?: string;
  driveReadyToPrintFileId?: string;
  driveReadyToPrintUrl?: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
}

export const CALENDAR_SIZE_SPECS: Record<
  CalendarSize,
  {
    id: CalendarSize;
    label: string;
    inches: string;
    aspectRatio: string;
    printWidthPx: number;
    printHeightPx: number;
    description: string;
  }
> = {
  '8x6': {
    id: '8x6',
    label: '8 × 6 Inches',
    inches: '8" W × 6" H',
    aspectRatio: '4 / 3',
    printWidthPx: 2400,
    printHeightPx: 1800,
    description: 'Classic landscape desk calendar with spacious photo & grid view.',
  },
  '8x4': {
    id: '8x4',
    label: '8 × 4 Inches',
    inches: '8" W × 4" H',
    aspectRatio: '2 / 1',
    printWidthPx: 2400,
    printHeightPx: 1200,
    description: 'Compact panoramic desk strip ideal for workspaces.',
  },
};

export const FRAME_SHAPES: FrameShapeDefinition[] = [
  { id: 'rect', name: 'Classic Rectangle', description: 'Sharp edges', borderRadius: '0px' },
  { id: 'rounded', name: 'Soft Rounded', description: 'Smooth corners', borderRadius: '18px' },
  { id: 'circle', name: 'Circle Portrait', description: 'Circular cutout', clipPath: 'circle(48% at 50% 50%)' },
  { id: 'oval', name: 'Elegant Oval', description: 'Elliptical frame', clipPath: 'ellipse(48% 46% at 50% 50%)' },
  { id: 'arch', name: 'Royal Arch', description: 'Curved dome top', borderRadius: '50% 50% 8px 8px / 40% 40% 8px 8px' },
  { id: 'hexagon', name: 'Geometric Hex', description: 'Six-sided prism', clipPath: 'polygon(25% 2%, 75% 2%, 98% 50%, 75% 98%, 25% 98%, 2% 50%)' },
  { id: 'heart', name: 'Heart Cutout', description: 'Heart silhouette', clipPath: 'polygon(50% 92%, 14% 58%, 4% 38%, 6% 20%, 18% 8%, 34% 8%, 50% 24%, 66% 8%, 82% 8%, 94% 20%, 96% 38%, 86% 58%)' },
  { id: 'polaroid', name: 'Chamfer Diamond', description: 'Beveled octagon', clipPath: 'polygon(14% 0%, 86% 0%, 100% 14%, 100% 86%, 86% 100%, 14% 100%, 0% 86%, 0% 14%)' },
];
