import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { poseData, metricsData } = await request.json();

    if (!poseData) {
      return NextResponse.json(
        { error: 'Missing pose data' },
        { status: 400 }
      );
    }

    // Check if analysis already exists
    const existingAnalysis = await prisma.analysis.findUnique({
      where: { videoId: id },
    });

    let analysis;
    if (existingAnalysis) {
      // Update existing analysis
      analysis = await prisma.analysis.update({
        where: { id: existingAnalysis.id },
        data: {
          poseData: JSON.stringify(poseData),
          metricsData: metricsData ? JSON.stringify(metricsData) : null,
          cadence: metricsData?.cadence || null,
          avgStrideLength: metricsData?.avgStrideLength || null,
          footStrikeType: metricsData?.footStrikeType || null,
        },
      });
    } else {
      // Create new analysis
      analysis = await prisma.analysis.create({
        data: {
          videoId: id,
          poseData: JSON.stringify(poseData),
          metricsData: metricsData ? JSON.stringify(metricsData) : null,
          cadence: metricsData?.cadence || null,
          avgStrideLength: metricsData?.avgStrideLength || null,
          footStrikeType: metricsData?.footStrikeType || null,
        },
      });
    }

    return NextResponse.json({ analysisId: analysis.id });
  } catch (error) {
    console.error('Analysis save error:', error);
    return NextResponse.json(
      { error: 'Failed to save analysis' },
      { status: 500 }
    );
  }
}
