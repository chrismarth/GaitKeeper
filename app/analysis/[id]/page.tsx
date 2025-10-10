import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';
import AnalysisView from '@/components/analysis-view';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

interface AnalysisPageProps {
  params: {
    id: string;
  };
}

export default async function AnalysisPage({ params }: AnalysisPageProps) {
  const video = await prisma.video.findUnique({
    where: { id: params.id },
    include: {
      analysis: {
        include: {
          suggestions: true,
        },
      },
    },
  });

  if (!video) {
    notFound();
  }

  // Fetch chat messages
  const chatMessages = await prisma.chatMessage.findMany({
    where: { videoId: params.id },
    orderBy: { createdAt: 'asc' },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{video.name}</h1>
              <p className="text-sm text-gray-600">
                {video.analysis ? 'Analysis complete' : 'Ready to analyze'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 py-6">
        <AnalysisView video={video} chatMessages={chatMessages} />
      </div>
    </div>
  );
}
