import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/admin/stats
 * Get admin dashboard statistics
 */
export async function GET(request: NextRequest) {
  try {
    // Verify admin
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }
    
    // Calculate time ranges
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Get stats in parallel
    const [
      totalTickets,
      todayTickets,
      totalRevenue,
      todayRevenue,
      totalPayouts,
      activePlayers,
      totalUsers,
      completedDraws,
    ] = await Promise.all([
      // Total tickets
      prisma.ticket.count(),
      
      // Today's tickets
      prisma.ticket.count({
        where: { createdAt: { gte: today } },
      }),
      
      // Total revenue (from completed ticket purchases)
      prisma.transaction.aggregate({
        where: { type: 'TICKET_PURCHASE', status: 'COMPLETED' },
        _sum: { amount: true },
      }),
      
      // Today's revenue
      prisma.transaction.aggregate({
        where: {
          type: 'TICKET_PURCHASE',
          status: 'COMPLETED',
          createdAt: { gte: today },
        },
        _sum: { amount: true },
      }),
      
      // Total payouts
      prisma.transaction.aggregate({
        where: { type: 'WINNING_PAYOUT', status: 'COMPLETED' },
        _sum: { amount: true },
      }),
      
      // Active players (have purchased in last 30 days)
      prisma.ticket.groupBy({
        by: ['userId'],
        where: { createdAt: { gte: thirtyDaysAgo } },
      }).then(users => users.length),
      
      // Total users
      prisma.user.count(),
      
      // Completed draws
      prisma.draw.count({ where: { status: 'COMPLETED' } }),
    ]);
    
    // Calculate house edge
    const revenue = Math.abs(totalRevenue._sum.amount || 0);
    const payouts = totalPayouts._sum.amount || 0;
    const houseEdge = revenue > 0 ? ((revenue - payouts) / revenue) * 100 : 0;
    
    return NextResponse.json({
      totalTicketsSold: totalTickets,
      todayTicketsSold: todayTickets,
      totalRevenue: revenue,
      todayRevenue: Math.abs(todayRevenue._sum.amount || 0),
      totalPayouts: payouts,
      activePlayers,
      totalUsers,
      completedDraws,
      houseEdge: Math.round(houseEdge * 100) / 100,
      mode: {
        demoMode: process.env.DEMO_MODE !== 'false',
        realMoneyEnabled: process.env.REAL_MONEY_ENABLED === 'true',
      },
    });
    
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
