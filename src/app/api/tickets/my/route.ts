import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/tickets/my
 * Get current user's tickets
 */
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    
    // Fetch user's tickets with draw info
    const tickets = await prisma.ticket.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        draw: {
          select: {
            drawId: true,
            drawDate: true,
            winningNumber: true,
            status: true,
          },
        },
      },
    });
    
    // Format response
    const formattedTickets = tickets.map(ticket => ({
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      cost: ticket.cost,
      status: ticket.status,
      isWinner: ticket.isWinner,
      payoutAmount: ticket.payoutAmount,
      drawId: ticket.draw.drawId,
      drawDate: ticket.draw.drawDate,
      drawStatus: ticket.draw.status,
      winningNumber: ticket.draw.winningNumber,
      createdAt: ticket.createdAt,
      purchasedAt: ticket.purchasedAt,
    }));
    
    return NextResponse.json({ tickets: formattedTickets });
    
  } catch (error) {
    console.error('Fetch tickets error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tickets' },
      { status: 500 }
    );
  }
}
