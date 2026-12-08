import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';

export interface DriveUploadResult {
  folderId?: string;
  folderUrl?: string;
  rawFileId?: string;
  rawFileUrl?: string;
  printFileId?: string;
  printFileUrl?: string;
  driveEnabled: boolean;
  error?: string;
}

export function isGoogleDriveConfigured(overrideFolderId?: string): boolean {
  const clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY;
  const folderId = overrideFolderId || process.env.GOOGLE_DRIVE_FOLDER_ID;
  return Boolean(clientEmail && privateKey && folderId);
}

function createDriveClient() {
  const clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL || '';
  const rawKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY || '';
  const privateKey = rawKey.replace(/\\n/g, '\n');

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/drive'],
  });

  return google.drive({ version: 'v3', auth });
}

async function uploadLocalImageToDriveFolder(params: {
  drive: ReturnType<typeof google.drive>;
  parentFolderId: string;
  localPublicPath: string;
  targetFileName: string;
}): Promise<{ id?: string; url?: string }> {
  const safeName = path.basename(params.localPublicPath);
  const fullPath = path.join(process.cwd(), 'public', 'uploads', safeName);
  if (!fs.existsSync(fullPath)) return {};

  const ext = path.extname(safeName).toLowerCase();
  const mimeType =
    ext === '.png'
      ? 'image/png'
      : ext === '.webp'
      ? 'image/webp'
      : 'image/jpeg';

  const buffer = fs.readFileSync(fullPath);
  const res = await params.drive.files.create({
    requestBody: {
      name: params.targetFileName,
      parents: [params.parentFolderId],
    },
    media: {
      mimeType,
      body: Readable.from(buffer),
    },
    fields: 'id, webViewLink, webContentLink',
  });

  const fileId = res.data.id || undefined;
  if (fileId) {
    // Allow anyone with link (staff/admin) to inspect/download cleanly
    try {
      await params.drive.permissions.create({
        fileId,
        requestBody: { role: 'reader', type: 'anyone' },
      });
    } catch {
      // Ignore permission restriction in Workspace domains
    }
  }

  return {
    id: fileId,
    url: res.data.webViewLink || res.data.webContentLink || undefined,
  };
}

/**
 * Creates a dedicated folder in Google Drive for the order and uploads
 * both the customer's RAW photo and the 300-DPI READY-TO-PRINT sheet.
 */
export async function syncOrderAssetsToGoogleDrive(params: {
  orderId: string;
  customerName: string;
  size: string;
  rawPhotoUrl: string;
  readyToPrintUrl: string;
  overrideFolderId?: string;
}): Promise<DriveUploadResult> {
  const rootFolderId =
    params.overrideFolderId || process.env.GOOGLE_DRIVE_FOLDER_ID || '';

  if (!isGoogleDriveConfigured(rootFolderId)) {
    return { driveEnabled: false };
  }

  try {
    const drive = createDriveClient();

    // 1. Create Order subfolder inside root Drive folder
    const folderRes = await drive.files.create({
      requestBody: {
        name: `${params.orderId} - ${params.customerName} (${params.size})`,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [rootFolderId],
      },
      fields: 'id, webViewLink',
    });

    const orderFolderId = folderRes.data.id || rootFolderId;
    const orderFolderUrl = folderRes.data.webViewLink || undefined;

    // 2. Upload Raw Customer Photo & Ready-to-Print PNG in parallel
    const [rawRes, printRes] = await Promise.all([
      params.rawPhotoUrl
        ? uploadLocalImageToDriveFolder({
            drive,
            parentFolderId: orderFolderId,
            localPublicPath: params.rawPhotoUrl,
            targetFileName: `${params.orderId}_RAW_PHOTO${path.extname(params.rawPhotoUrl) || '.jpg'}`,
          })
        : Promise.resolve<{ id?: string; url?: string }>({}),
      params.readyToPrintUrl
        ? uploadLocalImageToDriveFolder({
            drive,
            parentFolderId: orderFolderId,
            localPublicPath: params.readyToPrintUrl,
            targetFileName: `${params.orderId}_READY_TO_PRINT_${params.size}.png`,
          })
        : Promise.resolve<{ id?: string; url?: string }>({}),
    ]);

    return {
      driveEnabled: true,
      folderId: orderFolderId,
      folderUrl: orderFolderUrl,
      rawFileId: rawRes.id,
      rawFileUrl: rawRes.url,
      printFileId: printRes.id,
      printFileUrl: printRes.url,
    };
  } catch (err: unknown) {
    console.warn('Google Drive upload warning:', err);
    return {
      driveEnabled: true,
      error: err instanceof Error ? err.message : 'Google Drive upload failed',
    };
  }
}
