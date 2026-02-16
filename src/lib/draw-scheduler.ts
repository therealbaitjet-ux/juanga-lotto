import { prisma } from './prisma';
import { 
  generateWinningNumber, 
  generateServerSeed, 
  hashServerSeed 
} from './rng';
import { DrawStatus } from '@prisma/client';

/**
 * Draw Scheduler
 * Manages lottery draws for 4PM and 8PM ET daily
 */

const DRAW_HOURS = [16, 20]; // 4PM and 8PM in 24h format
const DRAW_TIMEZONE = 'America/New_York';

/**
 * Get the next draw time
 */
export function getNextDrawTime(): Date {
  const now = new Date();
  const etNow = new Date(now.toLocaleString('en-US', { timeZone: DRAW_TIMEZONE }));
  const currentHour = etNow.getHours();
  
  let nextHour: number;
  let daysToAdd = 0;
  
  // Find next draw hour
  const nextDrawHour = DRAW_HOURS.find(h => h > currentHour);
  
  if (nextDrawHour) {
    nextHour = nextDrawHour;
  } else {
    // Both draws passed, go to first draw tomorrow
    nextHour = DRAW_HOURS[0];
    daysToAdd = 1;
  }
  
  // Create next draw date in ET
  const nextDraw = new Date(etNow);
  nextDraw.setHours(nextHour, 0, 0, 0);
  nextDraw.setDate(nextDraw.getDate() + daysToAdd);
  
  // Convert back to UTC for storage
  return new Date(nextDraw.toLocaleString('en-US', { timeZone: 'UTC' }));
}

/**
 * Get the current draw (if we're within a draw window)
 */
export function getCurrentDrawSlot(): { date: Date; hour: number } | null {
  const now = new Date();
  const etNow = new Date(now.toLocaleString('en-US', { timeZone: DRAW_TIMEZONE }));
  const currentHour = etNow.getHours();
  
  // Check if we're within a draw hour (allow 1 hour window)
  const drawHour = DRAW_HOURS.find(h => h === currentHour || h === currentHour - 1);
  
  if (drawHour) {
    const drawDate = new Date(etNow);
    drawDate.setHours(drawHour, 0, 0, 0);
    return { 
      date: new Date(drawDate.toLocaleString('en-US', { timeZone: 'UTC' })),
      hour: drawHour 
    };
  }
  
  return null;
}

/**
 * Generate draw ID in format: YYYY-MM-DD-{16|20}
 */
export function generateDrawId(date: Date, hour: number): string {
  const dateStr = date.toISOString().split('T')[0];
  return `${dateStr}-${hour}`;
}

/**
 * Create a scheduled draw
 */
export async function createScheduledDraw(date: Date, hour: number) {
  const drawId = generateDrawId(date, hour);
  
  // Check if draw already exists
  const existing = await prisma.draw.findUnique({
    where: { drawId },
  });
  
  if (existing) {
    return existing;
  }
  
  return prisma.draw.create({
    data: {
      drawId,
      drawDate: date,
      timeSlot: hour,
      status: DrawStatus.SCHEDULED,
    },
  });
}

/**
 * Commit to a draw (generate and store hash of seed)
 */
export async function commitToDraw(drawId: string) {
  const serverSeed = generateServerSeed();
  const serverSeedHash = hashServerSeed(serverSeed, drawId);
  
  const draw = await prisma.draw.update({
    where: { drawId },
    data: {
      status: DrawStatus.COMMITTED,
      serverSeed,
      serverSeedHash,
    },
  });
  
  // Log the commit
  await prisma.auditLog.create({
    data: {
      action: 'DRAW_COMMITTED',
      entityType: 'Draw',
      entityId: draw.id,
      newValue: { drawId, serverSeedHash },
    },
  });
  
  return { draw, serverSeed };
}

/**
 * Execute a draw (reveal and generate winning number)
 */
export async function executeDraw(drawId: string) {
  return prisma.$transaction(async (tx) => {
    const draw = await tx.draw.findUnique({
      where: { drawId },
      include: { tickets: true },
    });
    
    if (!draw) {
      throw new Error(`Draw ${drawId} not found`);
    }
    
    if (draw.status === DrawStatus.COMPLETED) {
      return draw; // Already completed, idempotent
    }
    
    if (!draw.serverSeed) {
      throw new Error(`Draw ${drawId} has no committed seed`);
    }
    
    // Generate winning number
    const winningNumber = generateWinningNumber();
    
    // Calculate results
    let totalPayouts = 0;
    const winningTickets = draw.tickets.filter(t => t.ticketNumber === winningNumber);
    
    for (const ticket of winningTickets) {
      const payout = ticket.cost * 5000; // 5000:1 payout
      totalPayouts += payout;
      
      // Update ticket
      await tx.ticket.update({
        where: { id: ticket.id },
        data: {
          status: 'WON',
          isWinner: true,
          payoutAmount: payout,
          resultCheckedAt: new Date(),
        },
      });
      
      // Credit user
      await tx.user.update({
        where: { id: ticket.userId },
        data: {
          demoBalance: { increment: payout },
        },
      });
      
      // Create payout transaction
      await tx.transaction.create({
        data: {
          type: 'WINNING_PAYOUT',
          status: 'COMPLETED',
          amount: payout,
          balanceAfter: 0, // Will be updated
          description: `Won ${winningNumber.toString().padStart(4, '0')} on draw ${drawId}`,
          userId: ticket.userId,
          processedAt: new Date(),
        },
      });
    }
    
    // Mark losing tickets
    await tx.ticket.updateMany({
      where: {
        drawId: draw.id,
        ticketNumber: { not: winningNumber },
      },
      data: {
        status: 'LOST',
        isWinner: false,
        resultCheckedAt: new Date(),
      },
    });
    
    // Update draw
    const completedDraw = await tx.draw.update({
      where: { id: draw.id },
      data: {
        status: DrawStatus.COMPLETED,
        winningNumber,
        totalPayouts,
        completedAt: new Date(),
      },
    });
    
    // Log completion
    await tx.auditLog.create({
      data: {
        action: 'DRAW_COMPLETED',
        entityType: 'Draw',
        entityId: draw.id,
        newValue: { 
          drawId, 
          winningNumber, 
          totalPayouts,
          winnersCount: winningTickets.length,
        },
      },
    });
    
    return completedDraw;
  });
}

/**
 * Backfill missed draws
 */
export async function backfillMissedDraws() {
  const now = new Date();
  const results = [];
  
  // Check last 7 days for missed draws
  for (let i = 0; i < 7; i++) {
    const checkDate = new Date(now);
    checkDate.setDate(checkDate.getDate() - i);
    
    for (const hour of DRAW_HOURS) {
      const drawId = generateDrawId(checkDate, hour);
      const drawTime = new Date(checkDate);
      drawTime.setHours(hour, 0, 0, 0);
      
      // Only process if draw time has passed
      if (drawTime < now) {
        const existing = await prisma.draw.findUnique({
          where: { drawId },
        });
        
        if (!existing) {
          // Create and execute missed draw
          await createScheduledDraw(checkDate, hour);
          const { draw } = await commitToDraw(drawId);
          const completed = await executeDraw(drawId);
          results.push({ drawId, action: 'backfilled', winningNumber: completed.winningNumber });
        } else if (existing.status !== DrawStatus.COMPLETED) {
          // Complete incomplete draw
          const completed = await executeDraw(drawId);
          results.push({ drawId, action: 'completed', winningNumber: completed.winningNumber });
        }
      }
    }
  }
  
  return results;
}

/**
 * Get upcoming draws
 */
export async function getUpcomingDraws(limit = 5) {
  const now = new Date();
  
  return prisma.draw.findMany({
    where: {
      drawDate: { gte: now },
      status: { in: [DrawStatus.SCHEDULED, DrawStatus.COMMITTED] },
    },
    orderBy: { drawDate: 'asc' },
    take: limit,
  });
}

/**
 * Get recent completed draws
 */
export async function getRecentDraws(limit = 10) {
  return prisma.draw.findMany({
    where: { status: DrawStatus.COMPLETED },
    orderBy: { completedAt: 'desc' },
    take: limit,
  });
}
