import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const querySchema = z.object({
  limit: z.string().optional().default('20'),
  offset: z.string().optional().default('0'),
  status: z.enum(['SCHEDULED', 'COMMITTED', 'COMPLETED', 'CANCELLED']).optional(),
});

/**
 * GET /api/draw/history
 * Get draw history (public endpoint)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = querySchema.parse({
      limit: searchParams.get('limit') || '20',
      offset: searchParams.get('offset') || '0',
      status: searchParams.get('status') || undefined,
    });
    
    const limit = parseInt(params.limit);
    const offset = parseInt(params.offset);
    
    // Build where clause
    const where = params.status ? { status: params.status } : {};
    
    // Get draws
    const draws = await prisma.draw.findMany({
      where,
      orderBy: { drawDate: 'desc' },
      skip: offset,
      take: limit,
      include: {
        _count: {
          select: { tickets: true },
        },
      },
    });
    
    // Get total count
    const total = await prisma.draw.count({ where });
    
    // Format response
    const formattedDraws = draws.map(draw => ({
      id: draw.id,
      drawId: draw.drawId,
      drawDate: draw.drawDate,
      timeSlot: draw.timeSlot,
      status: draw.status,
      winningNumber: draw.winningNumber,
      totalTickets: draw.totalTickets,
      totalSales: draw.totalSales,
      totalPayouts: draw.totalPayouts,
      serverSeedHash: draw.serverSeedHash,
      ticketCount: draw._count.tickets,
    }));
    
    return NextResponse.json({
      draws: formattedDraws,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
    
  } catch (error) {
    console.error('Draw history error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: error.errors },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch draw history' },
      { status: 500 }
    );
  }
}
