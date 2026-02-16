import type { Metadata } from 'next';
import { PlayerLayout } from './layout';

export const metadata: Metadata = {
  title: 'Juanga Lotto - Play & Win',
  description: 'Play the 4-digit lottery with daily draws at 4PM and 8PM ET',
};

export default function PlayerPage() {
  return <PlayerLayout />;
}
