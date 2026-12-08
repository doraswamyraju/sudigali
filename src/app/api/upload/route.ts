import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const multi = formData.getAll('files') as File[];
    const single = formData.get('file') as File | null;

    const incoming: File[] = multi.length > 0 ? multi : single ? [single] : [];
    if (incoming.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const savedFiles: { url: string; originalName: string; filename: string }[] = [];

    for (const file of incoming) {
      if (!file.type.startsWith('image/')) continue;
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const ext = path.extname(file.name) || '.png';
      const filename = `sud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
      fs.writeFileSync(path.join(uploadsDir, filename), buffer);

      savedFiles.push({
        url: `/uploads/${filename}`,
        originalName: file.name,
        filename,
      });
    }

    if (savedFiles.length === 0) {
      return NextResponse.json({ error: 'No valid image files uploaded' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      url: savedFiles[0].url,
      files: savedFiles,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
