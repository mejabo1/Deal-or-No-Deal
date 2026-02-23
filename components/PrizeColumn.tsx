import React from 'react';
import { Prize } from '../types';

interface PrizeColumnProps {
  prizes: Prize[];
  remainingPrizeRanks: Set<number>;
  side: 'left' | 'right';
}

export const PrizeColumn: React.FC<PrizeColumnProps> = ({ prizes, remainingPrizeRanks, side }) => {
  const isLeft = side === 'left';
  
  return (
    <div className={`flex flex-col gap-1 w-full max-w-[250px] ${isLeft ? 'items-end' : 'items-start'}`}>
      {prizes.map((prize) => {
        const isActive = remainingPrizeRanks.has(prize.rank);
        const baseColor = isLeft ? 'bg-blue-900/40 border-blue-500/30' : 'bg-red-900/40 border-red-500/30';
        const activeColor = isLeft ? 'bg-blue-600 border-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-red-600 border-red-400 shadow-[0_0_10px_rgba(239,68,68,0.5)]';

        return (
          <div
            key={prize.rank}
            className={`
              w-full py-1 px-3 border rounded text-xs sm:text-sm font-bold flex items-center transition-all duration-500
              ${isActive ? `${activeColor} text-white scale-100` : `${baseColor} text-gray-600 border-gray-800 scale-95 opacity-40`}
            `}
          >
            <span className="w-6 shrink-0 text-center opacity-70 mr-2 font-mono">{prize.rank}</span>
            <span className="truncate">{prize.text}</span>
          </div>
        );
      })}
    </div>
  );
};
