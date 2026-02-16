import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getNextDrawTime, generateDrawId } from '@/lib/draw-scheduler';

/**
 * GET /api/draw/current
 * Get the current/next draw information
 */
export async function GET(request: NextRequest) {
  try {
    const nextDrawTime = getNextDrawTime();
    const hour = nextDrawTime.getHours();
    const drawId = generateDrawId(nextDrawTime, hour);
    
    let draw = await prisma.draw.findUnique({
      where: { drawId },
      include: {
        _count: {
          select: { tickets: true },
        },
      },
    });
    
    // Create if doesn't exist
    if (!draw) {
      draw = await prisma.draw.create({
        data: {
          drawId,
          drawDate: nextDrawTime,
          timeSlot: hour,
          status: 'SCHEDULED',
        },
        include: {
          _count: {
            select: { tickets: true },
          },
        },
      });
    }
    
    // Get user's tickets for this draw if authenticated
    let myTickets = [];
    const session = await getServerSession(authOptions);
    if (session?.user) {
      const tickets = await prisma.ticket.findMany({
        where: {
          userId: session.user.id,
          drawId: draw.id,
        },
      });
      myTickets = tickets.map(t => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        status: t.status,
      }));
    }
    
    return NextResponse.json({
      draw: {
        id: draw.id,
        drawId: draw.drawId,
        drawDate: draw.drawDate,
        timeSlot: draw.timeSlot,
        status: draw.status,
        serverSeedHash: draw.serverSeedHash,
        ticketCount: draw._count.tickets,
        totalSales: draw.totalSales,
      },
      myTickets,
      nextDrawTime: nextDrawTime.toISOString(),
    });
    
  } catch (error) {
    console.error('Current draw error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch current draw' },
      { status: 500 }
    );
  }
}
