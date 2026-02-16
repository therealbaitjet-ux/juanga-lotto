import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { isValidTicketNumber } from '@/lib/rng';
import { getNextDrawTime, generateDrawId, createScheduledDraw } from '@/lib/draw-scheduler';

const purchaseSchema = z.object({
  ticketNumber: z.number().int().min(0).max(9999),
  cost: z.number().int().min(100).max(10000), // $1 to $100
  isDemo: z.boolean().default(true),
});

/**
 * POST /api/tickets/purchase
 * Purchase a lottery ticket
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Parse and validate request
    const body = await request.json();
    const { ticketNumber, cost, isDemo } = purchaseSchema.parse(body);
    
    // Validate ticket number
    if (!isValidTicketNumber(ticketNumber)) {
      return NextResponse.json(
        { error: 'Invalid ticket number. Must be 0000-9999.' },
        { status: 400 }
      );
    }
    
    // Check real money mode restrictions
    if (!isDemo) {
      // Triple gate check for real money
      const demoMode = process.env.DEMO_MODE !== 'false';
      const realMoneyEnabled = process.env.REAL_MONEY_ENABLED === 'true';
      const complianceRequired = process.env.COMPLIANCE_REQUIRED !== 'false';
      
      if (demoMode && !realMoneyEnabled) {
        return NextResponse.json(
          { error: 'Real money mode is not enabled' },
          { status: 403 }
        );
      }
      
      if (complianceRequired && !session.user.complianceAccepted) {
        return NextResponse.json(
          { error: 'Compliance acceptance required for real money play' },
          { status: 403 }
        );
      }
      
      // TODO: Add age verification, KYC checks, jurisdiction checks
    }
    
    // Get user with current balance
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Check balance
    const balanceField = isDemo ? 'demoBalance' : 'realBalance';
    const currentBalance = isDemo ? user.demoBalance : user.realBalance;
    
    if (currentBalance < cost) {
      return NextResponse.json(
        { error: 'Insufficient balance' },
        { status: 400 }
      );
    }
    
    // Get or create next draw
    const nextDrawTime = getNextDrawTime();
    const hour = nextDrawTime.getHours();
    const drawId = generateDrawId(nextDrawTime, hour);
    
    let draw = await prisma.draw.findUnique({
      where: { drawId },
    });
    
    if (!draw) {
      draw = await createScheduledDraw(nextDrawTime, hour);
    }
    
    // Execute purchase in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct balance
      await tx.user.update({
        where: { id: user.id },
        data: { [balanceField]: { decrement: cost } },
      });
      
      // Create transaction record
      const transaction = await tx.transaction.create({
        data: {
          type: 'TICKET_PURCHASE',
          status: 'COMPLETED',
          amount: -cost,
          balanceAfter: currentBalance - cost,
          description: `Purchased ticket ${ticketNumber.toString().padStart(4, '0')} for draw ${drawId}`,
          userId: user.id,
          processedAt: new Date(),
        },
      });
      
      // Create ticket
      const ticket = await tx.ticket.create({
        data: {
          ticketNumber,
          cost,
          status: 'ACTIVE',
          userId: user.id,
          drawId: draw.id,
          transactionId: transaction.id,
          purchasedAt: new Date(),
        },
      });
      
      // Update draw stats
      await tx.draw.update({
        where: { id: draw.id },
        data: {
          totalTickets: { increment: 1 },
          totalSales: { increment: cost },
        },
      });
      
      return { ticket, transaction };
    });
    
    // Log audit
    await prisma.auditLog.create({
      data: {
        action: 'TICKET_PURCHASED',
        entityType: 'Ticket',
        entityId: result.ticket.id,
        userId: user.id,
        newValue: {
          ticketNumber,
          cost,
          drawId,
          isDemo,
        },
      },
    });
    
    return NextResponse.json({
      success: true,
      ticket: {
        id: result.ticket.id,
        ticketNumber: result.ticket.ticketNumber,
        cost: result.ticket.cost,
        status: result.ticket.status,
        drawId: draw.drawId,
        createdAt: result.ticket.createdAt,
      },
      newBalance: currentBalance - cost,
    });
    
  } catch (error) {
    console.error('Ticket purchase error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to purchase ticket', message: (error as Error).message },
      { status: 500 }
    );
  }
}
