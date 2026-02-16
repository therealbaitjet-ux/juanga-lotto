import { randomInt, randomBytes, createHash } from 'crypto';

/**
 * Cryptographically secure random number generator
 * Uses Node.js crypto module for CSPRNG
 */

/**
 * Generate a random 4-digit lottery number (0000-9999)
 */
export function generateWinningNumber(): number {
  return randomInt(0, 10000);
}

/**
 * Generate a cryptographically secure random seed
 */
export function generateServerSeed(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Generate a client seed (can be provided by user or system)
 */
export function generateClientSeed(): string {
  return randomBytes(16).toString('hex');
}

/**
 * Hash the server seed with the draw ID (commit phase)
 * This proves we committed to a seed before the draw
 */
export function hashServerSeed(serverSeed: string, drawId: string): string {
  return createHash('sha256')
    .update(serverSeed + drawId)
    .digest('hex');
}

/**
 * Verify that a server seed matches its hash
 */
export function verifyServerSeed(
  serverSeed: string,
  drawId: string,
  expectedHash: string
): boolean {
  const actualHash = hashServerSeed(serverSeed, drawId);
  return actualHash === expectedHash;
}

/**
 * Generate winning number from seeds (provably fair)
 * Combines server seed and client seed for transparency
 */
export function generateWinningNumberFromSeeds(
  serverSeed: string,
  clientSeed: string,
  drawId: string
): number {
  const combined = createHash('sha256')
    .update(serverSeed + clientSeed + drawId)
    .digest('hex');
  
  // Take first 8 hex chars and convert to number
  const hexSlice = combined.slice(0, 8);
  const numericValue = parseInt(hexSlice, 16);
  
  // Modulo to get 0-9999
  return numericValue % 10000;
}

/**
 * Format number as 4-digit string (e.g., 42 -> "0042")
 */
export function formatTicketNumber(number: number): string {
  return number.toString().padStart(4, '0');
}

/**
 * Calculate payout for a winning ticket
 * Standard lottery: $1 ticket wins $5000 for exact match
 */
export function calculatePayout(ticketCost: number): number {
  // 5000:1 payout ratio
  return ticketCost * 5000;
}

/**
 * Validate a ticket number is in valid range
 */
export function isValidTicketNumber(number: number): boolean {
  return Number.isInteger(number) && number >= 0 && number <= 9999;
}
