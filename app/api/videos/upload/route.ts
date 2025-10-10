import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getStorageAdapter } from '@/lib/storage';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const name = formData.get('name') as string;
    const thumbnail = formData.get('thumbnail') as string | null;

    if (!file || !name) {
      return NextResponse.json(
        { error: 'Missing file or name' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename
    const timestamp = Date.now();
    const fileName = `${timestamp}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

    // Save file using storage adapter
    const storage = getStorageAdapter();
    const filePath = await storage.save(buffer, fileName, 'videos');

    // Create video record in database
    const video = await prisma.video.create({
      data: {
        name,
        fileName,
        filePath,
        thumbnail: thumbnail || null,
      },
    });

    return NextResponse.json({ videoId: video.id });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}
