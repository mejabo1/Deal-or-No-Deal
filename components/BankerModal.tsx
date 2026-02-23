import React, { useState } from 'react';
import { BankerResponse } from '../types';

interface BankerModalProps {
  offer: BankerResponse | null;
  onDeal: () => void;
  onNoDeal: () => void;
  loading: boolean;
  isHypothetical?: boolean;
  onContinueHypothetical?: () => void;
}

export const BankerModal: React.FC<BankerModalProps> = ({ 
  offer, 
  onDeal, 
  onNoDeal, 
  loading, 
  isHypothetical = false,
  onContinueHypothetical 
}) => {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className={`
        bg-gradient-to-b ${isHypothetical ? 'from-blue-900 to-gray-900 border-blue-500' : 'from-gray-800 to-gray-900 border-yellow-500'} 
        border-2 rounded-xl max-w-lg w-full p-8 shadow-2xl relative overflow-hidden
      `}>
        
        {/* Decorative elements */}
        <div className={`absolute top-0 left-0 w-full h-2 ${isHypothetical ? 'bg-blue-500' : 'bg-yellow-500'}`}></div>
        
        <h2 className={`text-3xl font-display font-bold text-center mb-6 uppercase tracking-wider ${isHypothetical ? 'text-blue-400' : 'text-yellow-500'}`}>
          {isHypothetical ? "Hypothetical Offer" : "The Banker Calls..."}
        </h2>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-10 space-y-4">
            <div className={`animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 ${isHypothetical ? 'border-blue-500' : 'border-yellow-500'}`}></div>
            <p className="text-gray-400 italic animate-pulse">
              {isHypothetical ? "Calculating what could have been..." : "Calculating odds based on remaining prizes..."}
            </p>
          </div>
        ) : (
          <div className="space-y-6 text-center">
             
             {!revealed ? (
               <div className="py-10 flex flex-col items-center">
                 <p className="text-gray-300 text-lg mb-8 italic">
                   {isHypothetical 
                     ? "\"Let's see what I would have offered...\"" 
                     : "\"I have analyzed the board. The offer is ready...\""}
                 </p>
                 <button 
                   onClick={() => setRevealed(true)}
                   className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-8 rounded-lg shadow-lg border border-gray-500 transition-colors"
                 >
                   Reveal {isHypothetical && "Hypothetical"} Offer
                 </button>
                 <p className="mt-4 text-xs text-gray-500 uppercase tracking-widest">Confidential</p>
               </div>
             ) : (
               <div className="animate-fade-in">
                 <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 mb-6">
                   <p className="text-gray-300 italic text-lg">"{offer?.commentary}"</p>
                 </div>

                 <div className="py-4">
                   <p className="text-gray-400 uppercase text-xs font-bold tracking-[0.2em] mb-2">
                     {isHypothetical ? "Hypothetical Value" : "The Offer"}
                   </p>
                   <div className="text-4xl sm:text-5xl font-bold text-white drop-shadow-lg leading-tight">
                     {offer?.offerText}
                   </div>
                 </div>

                 <div className="flex gap-4 justify-center mt-8">
                   {isHypothetical ? (
                      <button 
                        onClick={onContinueHypothetical}
                        className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-display font-black text-xl py-4 rounded-lg shadow-lg transform transition active:scale-95 ring-4 ring-blue-800"
                      >
                        CONTINUE PLAYING
                      </button>
                   ) : (
                     <>
                       <button 
                        onClick={onDeal}
                        className="flex-1 bg-red-600 hover:bg-red-500 text-white font-display font-black text-xl py-4 rounded-lg shadow-lg transform transition active:scale-95 ring-4 ring-red-800"
                       >
                         DEAL
                       </button>
                       <button 
                        onClick={onNoDeal}
                        className="flex-1 bg-green-600 hover:bg-green-500 text-white font-display font-black text-xl py-4 rounded-lg shadow-lg transform transition active:scale-95 ring-4 ring-green-800"
                       >
                         NO DEAL
                       </button>
                     </>
                   )}
                 </div>
               </div>
             )}
          </div>
        )}
      </div>
    </div>
  );
};