import { readTable, writeTable } from './db';
import {
  AuthUser,
  CalendarBaseDesign,
  CalendarTemplate,
  OrderRecord,
  StoreSettings,
  UserRecord,
  UserRole,
} from '@/types';

const USERS_TABLE = 'users';
const BASES_TABLE = 'base_designs';
const TEMPLATES_TABLE = 'calendar_templates';
const ORDERS_TABLE = 'orders';
const SETTINGS_TABLE = 'settings';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildStarterBaseSvg(c1: string, c2: string, border: string): string {
  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><rect x="18" y="18" width="764" height="564" fill="none" stroke="${border}" stroke-opacity="0.35" stroke-width="3" rx="14"/></svg>`
  );
}

function buildStarterCalendarOverlay(w: number, h: number, dark: boolean): string {
  const fg = dark ? '#0f172a' : '#f8fafc';
  const muted = dark ? '#475569' : '#cbd5e1';
  const cardBg = dark ? 'rgba(255,255,255,0.88)' : 'rgba(15,23,42,0.78)';
  const gx = Math.round(w * 0.49);
  const gw = Math.round(w * 0.45);
  const gy = Math.round(h * 0.1);
  const gh = Math.round(h * 0.78);
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const colW = gw / 7;
  const headerSvg = days
    .map(
      (d, idx) =>
        `<text x="${gx + colW * idx + colW / 2}" y="${gy + 58}" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="${idx === 0 ? '#f43f5e' : muted}">${d}</text>`
    )
    .join('');

  let cells = '';
  for (let i = 1; i <= 31; i++) {
    const pos = i + 2;
    const row = Math.floor(pos / 7);
    const col = pos % 7;
    const cx = gx + colW * col + colW / 2;
    const cy = gy + 92 + row * ((gh - 105) / 5.2);
    cells += `<text x="${cx}" y="${cy}" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="${col === 0 ? '#f43f5e' : fg}">${i}</text>`;
  }

  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect x="${gx - 10}" y="${gy}" width="${gw + 20}" height="${gh}" rx="16" fill="${cardBg}" /><text x="${gx + 8}" y="${gy + 34}" font-family="sans-serif" font-size="24" font-weight="800" fill="${fg}">JANUARY 2027</text><line x1="${gx + 4}" y1="${gy + 68}" x2="${gx + gw - 4}" y2="${gy + 68}" stroke="${muted}" stroke-opacity="0.35" stroke-width="1.5"/>${headerSvg}${cells}</svg>`
  );
}

export function ensureInitialized(): void {
  const now = new Date().toISOString();
  const users = readTable<UserRecord>(USERS_TABLE);

  const superAdminEmail = (
    process.env.SUPERADMIN_EMAIL || 'rajugariventures@gmail.com'
  )
    .trim()
    .toLowerCase();

  if (users.length === 0) {
    const initialUsers: UserRecord[] = [
      {
        id: 'usr_superadmin',
        email: superAdminEmail,
        name: 'Sudigali Super Admin',
        phone: '9999999999',
        role: 'superadmin',
        authProvider: 'credentials',
        password: 'Super@2027',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_admin',
        email: 'admin@sudigali.sriddha.com',
        name: 'Store Admin',
        phone: '9888888888',
        role: 'admin',
        authProvider: 'credentials',
        password: 'Admin@2027',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_employee',
        email: 'employee@sudigali.sriddha.com',
        name: 'Production Employee',
        phone: '9777777777',
        role: 'employee',
        authProvider: 'credentials',
        password: 'Staff@2027',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_customer',
        email: 'customer@sudigali.sriddha.com',
        name: 'Demo Customer',
        phone: '9666666666',
        role: 'customer',
        authProvider: 'credentials',
        password: 'User@2027',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ];
    writeTable(USERS_TABLE, initialUsers);
  } else {
    const hasSuper = users.some((u) => u.email.toLowerCase() === superAdminEmail);
    if (!hasSuper) {
      users.unshift({
        id: 'usr_superadmin',
        email: superAdminEmail,
        name: 'Sudigali Super Admin',
        phone: '9999999999',
        role: 'superadmin',
        authProvider: 'credentials',
        password: 'Super@2027',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      writeTable(USERS_TABLE, users);
    }
  }

  const bases = readTable<CalendarBaseDesign>(BASES_TABLE);
  if (bases.length === 0) {
    writeTable<CalendarBaseDesign>(BASES_TABLE, [
      {
        id: 'base-walnut',
        name: 'Warm Walnut Craft',
        description: 'Plain natural wood texture backdrop',
        imageUrl: buildStarterBaseSvg('#3e2723', '#271915', '#d7ccc8'),
        price8x6: 349,
        price8x4: 279,
        isActive: true,
        createdBy: 'System',
        createdAt: now,
      },
      {
        id: 'base-ivory',
        name: 'Ivory Matte Classic',
        description: 'Neutral cream plain backdrop',
        imageUrl: buildStarterBaseSvg('#faf8f5', '#e7dfd3', '#b8a894'),
        price8x6: 329,
        price8x4: 259,
        isActive: true,
        createdBy: 'System',
        createdAt: now,
      },
      {
        id: 'base-navy-gold',
        name: 'Midnight Gold Accent',
        description: 'Deep slate plain design with champagne trim',
        imageUrl: buildStarterBaseSvg('#0f172a', '#1e293b', '#f59e0b'),
        price8x6: 379,
        price8x4: 299,
        isActive: true,
        createdBy: 'System',
        createdAt: now,
      },
    ]);
  }

  const templates = readTable<CalendarTemplate>(TEMPLATES_TABLE);
  if (templates.length === 0) {
    writeTable<CalendarTemplate>(TEMPLATES_TABLE, [
      {
        id: 'tpl-8x6-light',
        name: 'Classic Split Grid (8×6)',
        size: '8x6',
        overlayImageUrl: buildStarterCalendarOverlay(800, 600, true),
        photoSlot: { x: 6, y: 12, width: 40, height: 68 },
        textSlot: { enabled: true, x: 26, y: 88, defaultColor: '#FFFFFF', fontSize: 16 },
        isActive: true,
        createdBy: 'System',
        createdAt: now,
      },
      {
        id: 'tpl-8x6-dark',
        name: 'Executive Dark Grid (8×6)',
        size: '8x6',
        overlayImageUrl: buildStarterCalendarOverlay(800, 600, false),
        photoSlot: { x: 6, y: 12, width: 40, height: 68 },
        textSlot: { enabled: true, x: 26, y: 88, defaultColor: '#FBBF24', fontSize: 16 },
        isActive: true,
        createdBy: 'System',
        createdAt: now,
      },
      {
        id: 'tpl-8x4-light',
        name: 'Panoramic Light Strip (8×4)',
        size: '8x4',
        overlayImageUrl: buildStarterCalendarOverlay(800, 400, true),
        photoSlot: { x: 5, y: 10, width: 39, height: 74 },
        textSlot: { enabled: true, x: 24, y: 90, defaultColor: '#FFFFFF', fontSize: 14 },
        isActive: true,
        createdBy: 'System',
        createdAt: now,
      },
      {
        id: 'tpl-8x4-dark',
        name: 'Panoramic Night Grid (8×4)',
        size: '8x4',
        overlayImageUrl: buildStarterCalendarOverlay(800, 400, false),
        photoSlot: { x: 5, y: 10, width: 39, height: 74 },
        textSlot: { enabled: true, x: 24, y: 90, defaultColor: '#F8FAFC', fontSize: 14 },
        isActive: true,
        createdBy: 'System',
        createdAt: now,
      },
    ]);
  }

  const settings = readTable<StoreSettings>(SETTINGS_TABLE);
  if (settings.length === 0) {
    writeTable<StoreSettings>(SETTINGS_TABLE, [
      {
        storeName: 'Sudigali Calendar Studio',
        upiId: 'sudigali@upi',
        storeAddress: 'Sudigali Print Hub, Main Road',
        googleDriveFolderId: process.env.GOOGLE_DRIVE_FOLDER_ID || '',
      },
    ]);
  }
}

export function sanitizeUser(u: UserRecord): AuthUser {
  const { password: _p, ...safe } = u;
  return safe;
}

export function getAllUsers(): AuthUser[] {
  ensureInitialized();
  return readTable<UserRecord>(USERS_TABLE).map(sanitizeUser);
}

export function getUserByEmail(email: string): UserRecord | null {
  ensureInitialized();
  const norm = email.trim().toLowerCase();
  return readTable<UserRecord>(USERS_TABLE).find((u) => u.email.toLowerCase() === norm) || null;
}

export function getUserById(id: string): UserRecord | null {
  ensureInitialized();
  return readTable<UserRecord>(USERS_TABLE).find((u) => u.id === id) || null;
}

export function upsertGoogleUser(params: {
  email: string;
  name: string;
  picture?: string;
}): AuthUser {
  ensureInitialized();
  const users = readTable<UserRecord>(USERS_TABLE);
  const norm = params.email.trim().toLowerCase();
  const superAdminEmail = (
    process.env.SUPERADMIN_EMAIL || 'rajugariventures@gmail.com'
  )
    .trim()
    .toLowerCase();

  const now = new Date().toISOString();
  const idx = users.findIndex((u) => u.email.toLowerCase() === norm);

  if (idx >= 0) {
    if (!users[idx].isActive) {
      throw new Error('Your account has been deactivated by an administrator.');
    }
    users[idx] = {
      ...users[idx],
      name: users[idx].name || params.name,
      picture: params.picture || users[idx].picture,
      updatedAt: now,
    };
    writeTable(USERS_TABLE, users);
    return sanitizeUser(users[idx]);
  }

  // First-time Google user: role defaults to 'customer' (or 'superadmin' if matches SUPERADMIN_EMAIL)
  // phone starts as '' so UI prompts for phone number before serving the dashboard!
  const newUser: UserRecord = {
    id: `usr_g_${Date.now()}`,
    email: norm,
    name: params.name,
    phone: '',
    role: norm === superAdminEmail ? 'superadmin' : 'customer',
    authProvider: 'google',
    picture: params.picture,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
  users.unshift(newUser);
  writeTable(USERS_TABLE, users);
  return sanitizeUser(newUser);
}

export function createOrUpdateUser(params: {
  id?: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  password?: string;
  isActive?: boolean;
}): AuthUser {
  ensureInitialized();
  const users = readTable<UserRecord>(USERS_TABLE);
  const norm = params.email.trim().toLowerCase();
  const now = new Date().toISOString();

  const idx = params.id
    ? users.findIndex((u) => u.id === params.id)
    : users.findIndex((u) => u.email.toLowerCase() === norm);

  if (idx >= 0) {
    users[idx] = {
      ...users[idx],
      email: norm,
      name: params.name.trim(),
      phone: params.phone.trim(),
      role: params.role,
      isActive: params.isActive !== undefined ? params.isActive : users[idx].isActive,
      password: params.password ? params.password : users[idx].password,
      updatedAt: now,
    };
    writeTable(USERS_TABLE, users);
    return sanitizeUser(users[idx]);
  }

  const created: UserRecord = {
    id: `usr_${Date.now()}`,
    email: norm,
    name: params.name.trim(),
    phone: params.phone.trim(),
    role: params.role,
    authProvider: 'credentials',
    password: params.password || 'Sudigali@2027',
    isActive: params.isActive !== false,
    createdAt: now,
    updatedAt: now,
  };
  users.unshift(created);
  writeTable(USERS_TABLE, users);
  return sanitizeUser(created);
}

export function updateUserPhone(userId: string, phone: string): AuthUser {
  ensureInitialized();
  const users = readTable<UserRecord>(USERS_TABLE);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) throw new Error('User not found');
  users[idx].phone = phone.trim();
  users[idx].updatedAt = new Date().toISOString();
  writeTable(USERS_TABLE, users);
  return sanitizeUser(users[idx]);
}

export function deleteUserById(id: string): void {
  ensureInitialized();
  const users = readTable<UserRecord>(USERS_TABLE);
  writeTable(
    USERS_TABLE,
    users.filter((u) => u.id !== id)
  );
}

// Assets & Orders
export function getBaseDesigns(includeInactive = false): CalendarBaseDesign[] {
  ensureInitialized();
  const list = readTable<CalendarBaseDesign>(BASES_TABLE);
  return includeInactive ? list : list.filter((b) => b.isActive !== false);
}

export function saveBaseDesignsBulk(items: CalendarBaseDesign[]): CalendarBaseDesign[] {
  ensureInitialized();
  const list = readTable<CalendarBaseDesign>(BASES_TABLE);
  for (const item of items) {
    const idx = list.findIndex((b) => b.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
  }
  writeTable(BASES_TABLE, list);
  return list;
}

export function deleteBaseDesign(id: string): void {
  ensureInitialized();
  const list = readTable<CalendarBaseDesign>(BASES_TABLE);
  writeTable(
    BASES_TABLE,
    list.filter((b) => b.id !== id)
  );
}

export function getCalendarTemplates(includeInactive = false): CalendarTemplate[] {
  ensureInitialized();
  const list = readTable<CalendarTemplate>(TEMPLATES_TABLE);
  return includeInactive ? list : list.filter((t) => t.isActive !== false);
}

export function saveCalendarTemplatesBulk(items: CalendarTemplate[]): CalendarTemplate[] {
  ensureInitialized();
  const list = readTable<CalendarTemplate>(TEMPLATES_TABLE);
  for (const item of items) {
    const idx = list.findIndex((t) => t.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
  }
  writeTable(TEMPLATES_TABLE, list);
  return list;
}

export function deleteCalendarTemplate(id: string): void {
  ensureInitialized();
  const list = readTable<CalendarTemplate>(TEMPLATES_TABLE);
  writeTable(
    TEMPLATES_TABLE,
    list.filter((t) => t.id !== id)
  );
}

export function getAllOrders(): OrderRecord[] {
  ensureInitialized();
  return readTable<OrderRecord>(ORDERS_TABLE);
}

export function insertOrder(order: OrderRecord): OrderRecord {
  ensureInitialized();
  const orders = readTable<OrderRecord>(ORDERS_TABLE);
  orders.unshift(order);
  writeTable(ORDERS_TABLE, orders);
  return order;
}

export function updateOrder(
  orderId: string,
  updater: (o: OrderRecord) => OrderRecord
): OrderRecord {
  ensureInitialized();
  const orders = readTable<OrderRecord>(ORDERS_TABLE);
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx < 0) throw new Error('Order not found');
  orders[idx] = updater(orders[idx]);
  writeTable(ORDERS_TABLE, orders);
  return orders[idx];
}

export function getStoreSettings(): StoreSettings {
  ensureInitialized();
  const rows = readTable<StoreSettings>(SETTINGS_TABLE);
  return rows[0] || {
    storeName: 'Sudigali Calendar Studio',
    upiId: 'sudigali@upi',
    storeAddress: 'Sudigali Print Hub',
    googleDriveFolderId: process.env.GOOGLE_DRIVE_FOLDER_ID || '',
  };
}

export function saveStoreSettings(settings: StoreSettings): StoreSettings {
  ensureInitialized();
  writeTable(SETTINGS_TABLE, [settings]);
  return settings;
}
