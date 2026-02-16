import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Types
export interface Ticket {
  id: string;
  ticketNumber: number;
  cost: number;
  status: 'PENDING' | 'ACTIVE' | 'WON' | 'LOST' | 'EXPIRED';
  isWinner: boolean;
  payoutAmount: number;
  drawId: string;
  createdAt: string;
}

export interface Draw {
  id: string;
  drawId: string;
  drawDate: string;
  timeSlot: number;
  status: 'SCHEDULED' | 'COMMITTED' | 'COMPLETED' | 'CANCELLED';
  winningNumber: number | null;
  totalTickets: number;
  serverSeedHash: string | null;
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: 'PLAYER' | 'ADMIN';
  demoBalance: number;
  realBalance: number;
  complianceAccepted: boolean;
}

interface LottoState {
  // User state
  user: User | null;
  setUser: (user: User | null) => void;
  
  // Balance (in cents)
  demoBalance: number;
  realBalance: number;
  setBalance: (type: 'demo' | 'real', amount: number) => void;
  deductBalance: (type: 'demo' | 'real', amount: number) => boolean;
  addBalance: (type: 'demo' | 'real', amount: number) => void;
  
  // Tickets
  tickets: Ticket[];
  addTicket: (ticket: Ticket) => void;
  setTickets: (tickets: Ticket[]) => void;
  updateTicket: (id: string, updates: Partial<Ticket>) => void;
  
  // Draws
  currentDraw: Draw | null;
  upcomingDraws: Draw[];
  recentDraws: Draw[];
  setCurrentDraw: (draw: Draw | null) => void;
  setUpcomingDraws: (draws: Draw[]) => void;
  setRecentDraws: (draws: Draw[]) => void;
  
  // Draw animation state
  isDrawing: boolean;
  drawResult: number | null;
  setIsDrawing: (isDrawing: boolean) => void;
  setDrawResult: (result: number | null) => void;
  
  // UI state
  isLoading: boolean;
  error: string | null;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Mode
  isDemoMode: boolean;
  setDemoMode: (isDemo: boolean) => void;
  
  // Stats (for admin)
  stats: {
    totalTicketsSold: number;
    totalRevenue: number;
    totalPayouts: number;
    activePlayers: number;
    houseEdge: number;
  } | null;
  setStats: (stats: LottoState['stats']) => void;
  
  // Actions
  refreshData: () => Promise<void>;
  purchaseTicket: (number: number, cost: number) => Promise<{ success: boolean; error?: string }>;
}

export const useLottoStore = create<LottoState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      demoBalance: 10000, // $100 demo credits
      realBalance: 0,
      tickets: [],
      currentDraw: null,
      upcomingDraws: [],
      recentDraws: [],
      isDrawing: false,
      drawResult: null,
      isLoading: false,
      error: null,
      isDemoMode: true,
      stats: null,
      
      // Actions
      setUser: (user) => set({ user }),
      
      setBalance: (type, amount) => {
        if (type === 'demo') {
          set({ demoBalance: amount });
        } else {
          set({ realBalance: amount });
        }
      },
      
      deductBalance: (type, amount) => {
        const currentBalance = type === 'demo' ? get().demoBalance : get().realBalance;
        if (currentBalance < amount) {
          return false;
        }
        if (type === 'demo') {
          set({ demoBalance: currentBalance - amount });
        } else {
          set({ realBalance: currentBalance - amount });
        }
        return true;
      },
      
      addBalance: (type, amount) => {
        const currentBalance = type === 'demo' ? get().demoBalance : get().realBalance;
        if (type === 'demo') {
          set({ demoBalance: currentBalance + amount });
        } else {
          set({ realBalance: currentBalance + amount });
        }
      },
      
      addTicket: (ticket) => {
        set((state) => ({ tickets: [ticket, ...state.tickets] }));
      },
      
      setTickets: (tickets) => set({ tickets }),
      
      updateTicket: (id, updates) => {
        set((state) => ({
          tickets: state.tickets.map((t) =>
            t.id === id ? { ...t, ...updates } : t
          ),
        }));
      },
      
      setCurrentDraw: (draw) => set({ currentDraw: draw }),
      setUpcomingDraws: (draws) => set({ upcomingDraws: draws }),
      setRecentDraws: (draws) => set({ recentDraws: draws }),
      
      setIsDrawing: (isDrawing) => set({ isDrawing }),
      setDrawResult: (result) => set({ drawResult: result }),
      
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      
      setDemoMode: (isDemo) => set({ isDemoMode: isDemo }),
      
      setStats: (stats) => set({ stats }),
      
      refreshData: async () => {
        try {
          set({ isLoading: true, error: null });
          
          // Fetch current draw
          const drawRes = await fetch('/api/draw/current');
          if (drawRes.ok) {
            const draw = await drawRes.json();
            set({ currentDraw: draw });
          }
          
          // Fetch recent draws
          const historyRes = await fetch('/api/draw/history');
          if (historyRes.ok) {
            const draws = await historyRes.json();
            set({ recentDraws: draws });
          }
          
          // Fetch user tickets if logged in
          const ticketsRes = await fetch('/api/tickets/my');
          if (ticketsRes.ok) {
            const tickets = await ticketsRes.json();
            set({ tickets });
          }
        } catch (error) {
          set({ error: 'Failed to refresh data' });
        } finally {
          set({ isLoading: false });
        }
      },
      
      purchaseTicket: async (number, cost) => {
        const { isDemoMode, deductBalance, addTicket } = get();
        
        // Validate balance
        if (!deductBalance(isDemoMode ? 'demo' : 'real', cost)) {
          return { success: false, error: 'Insufficient balance' };
        }
        
        try {
          const res = await fetch('/api/tickets/purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ticketNumber: number,
              cost,
              isDemo: isDemoMode,
            }),
          });
          
          if (!res.ok) {
            const error = await res.json();
            // Refund on failure
            get().addBalance(isDemoMode ? 'demo' : 'real', cost);
            return { success: false, error: error.message || 'Purchase failed' };
          }
          
          const ticket = await res.json();
          addTicket(ticket);
          return { success: true };
        } catch (error) {
          // Refund on error
          get().addBalance(isDemoMode ? 'demo' : 'real', cost);
          return { success: false, error: 'Network error' };
        }
      },
    }),
    {
      name: 'juanga-lotto-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        demoBalance: state.demoBalance,
        isDemoMode: state.isDemoMode,
      }),
    }
  )
);
