import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { generateGaitSuggestions } from '@/lib/ai';
import { GaitMetrics } from '@/lib/metrics';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const analysis = await prisma.analysis.findUnique({
      where: { videoId: id },
      include: {
        suggestions: true,
      },
    });

    if (!analysis) {
      return NextResponse.json(
        { error: 'Analysis not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ suggestions: analysis.suggestions });
  } catch (error) {
    console.error('Error fetching suggestions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch suggestions' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const analysis = await prisma.analysis.findUnique({
      where: { videoId: id },
    });

    if (!analysis) {
      return NextResponse.json(
        { error: 'Analysis not found' },
        { status: 404 }
      );
    }

    // Parse metrics from stored data
    const metricsData = analysis.metricsData
      ? JSON.parse(analysis.metricsData)
      : null;

    if (!metricsData) {
      return NextResponse.json(
        { error: 'No metrics data available' },
        { status: 400 }
      );
    }

    // Generate suggestions using Claude
    const suggestions = await generateGaitSuggestions(metricsData as GaitMetrics);

    // Delete existing suggestions for this analysis
    await prisma.suggestion.deleteMany({
      where: { analysisId: analysis.id },
    });

    // Save new suggestions
    const savedSuggestions = await Promise.all(
      suggestions.map((s) =>
        prisma.suggestion.create({
          data: {
            analysisId: analysis.id,
            category: s.category,
            title: s.title,
            description: s.description,
            priority: s.priority,
          },
        })
      )
    );

    return NextResponse.json({ suggestions: savedSuggestions });
  } catch (error) {
    console.error('Suggestions generation error:', error);
    console.error('Error details:', error instanceof Error ? error.message : String(error));
    console.error('API Key present:', !!process.env.ANTHROPIC_API_KEY);
    return NextResponse.json(
      { error: 'Failed to generate suggestions', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
