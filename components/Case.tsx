import React from 'react';
import { CaseData } from '../types';

interface CaseProps {
  data: CaseData;
  onClick: (id: number) => void;
  disabled: boolean;
  highlight: boolean;
  size?: 'normal' | 'large';
}

export const Case: React.FC<CaseProps> = ({ data, onClick, disabled, highlight, size = 'normal' }) => {
  
  const isLarge = size === 'large';
  const isHighValue = data.prize.rank > 10; // Ranks 11-20 are "High" (Red)

  // Dynamic classes based on size
  const containerSize = isLarge 
    ? 'w-80 h-60 sm:w-[32rem] sm:h-[24rem] md:w-[40rem] md:h-[30rem] cursor-default' 
    : 'w-20 h-16 sm:w-24 sm:h-20 md:w-32 md:h-24 cursor-pointer hover:scale-105';
  
  const numberTextSize = isLarge 
    ? 'text-8xl sm:text-9xl' 
    : 'text-2xl sm:text-4xl';

  // Dramatic styling for the prize text
  const prizeTextStyles = isLarge
    ? isHighValue 
       ? 'text-red-600 drop-shadow-[0_2px_4px_rgba(220,38,38,0.3)]' 
       : 'text-blue-600 drop-shadow-[0_2px_4px_rgba(37,99,235,0.3)]'
    : 'text-gray-900';

  const prizeFontSize = isLarge
    ? 'text-4xl sm:text-6xl font-black p-8'
    : 'text-xs sm:text-sm md:text-base px-1';

  // Dramatic background for large reveal
  const backBackgroundStyle = isLarge
    ? isHighValue
       ? 'bg-red-50 border-red-500 shadow-[0_0_60px_rgba(239,68,68,0.5)]'
       : 'bg-blue-50 border-blue-500 shadow-[0_0_60px_rgba(59,130,246,0.5)]'
    : 'bg-white border-yellow-500 shadow-2xl';

  const shouldShake = isLarge && !data.isOpen;

  return (
    <div 
      className={`perspective-container ${containerSize} select-none transition-all duration-300 
        ${disabled && !isLarge ? 'cursor-default' : ''} 
        ${highlight && !isLarge ? 'scale-110 z-10' : ''} 
        ${data.isOpen && !data.isPlayerCase && !isLarge ? 'opacity-50' : ''}
        ${data.isOpen ? 'is-open' : ''}
        ${shouldShake ? 'animate-shake' : ''}
      `}
      onClick={() => !disabled && onClick(data.id)}
    >
      <div className="case-inner relative w-full h-full text-center">
        
        {/* Front of Case (Closed) */}
        <div className={`case-front absolute w-full h-full rounded-xl border-4 flex items-center justify-center shadow-2xl
          ${highlight ? 'bg-yellow-500 border-yellow-300 shadow-[0_0_20px_rgba(234,179,8,0.6)]' : 'bg-gradient-to-br from-gray-300 to-gray-500 border-gray-400'}
        `}>
           <div className="absolute inset-0 bg-black/10 rounded-xl shine"></div>
           <div className={`font-display font-black drop-shadow-md ${highlight ? 'text-black' : 'text-gray-900'} ${numberTextSize}`}>
             {data.id}
           </div>
        </div>

        {/* Back of Case (Open/Prize) */}
        <div className={`case-back absolute w-full h-full rounded-xl border-4 flex flex-col items-center justify-center overflow-hidden ${backBackgroundStyle}`}>
           <div className={`${isLarge ? 'text-xl mb-4 text-gray-500' : 'text-[10px] text-gray-500'} uppercase font-bold tracking-widest`}>
              {isLarge && (isHighValue ? "High Value" : "Low Value")}
              {!isLarge && "Prize"}
           </div>
           
           <div className={`font-bold leading-tight break-words px-4 ${prizeTextStyles} ${prizeFontSize} ${isLarge && data.isOpen ? 'zoom-in-slow' : ''}`}>
             {data.prize.text}
           </div>
        </div>

      </div>
      
      {data.isPlayerCase && !data.isOpen && !isLarge && (
        <div className="absolute -bottom-6 left-0 right-0 text-center">
            <span className="bg-yellow-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Your Case</span>
        </div>
      )}
    </div>
  );
};