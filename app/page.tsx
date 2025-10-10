import { prisma } from '@/lib/db';
import VideoList from '@/components/video-list';
import UploadDialog from '@/components/upload-dialog';
import { Activity } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const videos = await prisma.video.findMany({
    orderBy: { uploadedAt: 'desc' },
    include: {
      analysis: {
        select: {
          id: true,
          analyzedAt: true,
        },
      },
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="h-10 w-10 text-blue-600" />
              <div>
                <h1 className="text-4xl font-bold text-gray-900">GaitKeeper</h1>
                <p className="text-gray-600">Analyze and improve your running form</p>
              </div>
            </div>
            <UploadDialog />
          </div>
        </header>

        <main>
          <VideoList videos={videos} />
        </main>
      </div>
    </div>
  );
}
