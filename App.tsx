import React, { useState, useEffect, useMemo } from 'react';
import { PrizeColumn } from './components/PrizeColumn';
import { Case } from './components/Case';
import { BankerModal } from './components/BankerModal';
import { PRIZES, TOTAL_CASES, CASES_TO_OPEN_PER_ROUND } from './constants';
import { CaseData, GameStatus, Prize, BankerResponse } from './types';
import { getBankerOffer } from './services/geminiService';

// Helper to shuffle array
function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const App: React.FC = () => {
  // State
  const [cases, setCases] = useState<CaseData[]>([]);
  const [status, setStatus] = useState<GameStatus>(GameStatus.SELECT_YOUR_CASE);
  const [playerCaseId, setPlayerCaseId] = useState<number | null>(null);
  const [casesOpenedThisRound, setCasesOpenedThisRound] = useState(0);
  const [bankerOffer, setBankerOffer] = useState<BankerResponse | null>(null);
  const [isLoadingBanker, setIsLoadingBanker] = useState(false);
  const [finalResult, setFinalResult] = useState<React.ReactNode | null>(null);
  
  // New state for reveal animation
  const [revealingCase, setRevealingCase] = useState<CaseData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Banker Call State
  const [isBankerModalOpen, setIsBankerModalOpen] = useState(false);

  // Hypothetical Play State
  const [isHypothetical, setIsHypothetical] = useState(false);
  const [acceptedOffer, setAcceptedOffer] = useState<string | null>(null);

  // Initialize Game
  useEffect(() => {
    startNewGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNewGame = () => {
    const shuffledPrizes = shuffleArray(PRIZES);
    const initialCases: CaseData[] = Array.from({ length: TOTAL_CASES }, (_, i) => ({
      id: i + 1,
      prize: shuffledPrizes[i],
      isOpen: false,
      isPlayerCase: false,
    }));
    
    setCases(initialCases);
    setStatus(GameStatus.SELECT_YOUR_CASE);
    setPlayerCaseId(null);
    setCasesOpenedThisRound(0);
    setBankerOffer(null);
    setFinalResult(null);
    setRevealingCase(null);
    setIsProcessing(false);
    setIsBankerModalOpen(false);
    setIsHypothetical(false);
    setAcceptedOffer(null);
  };

  const remainingPrizeRanks = useMemo(() => {
    const ranks = new Set<number>();
    cases.forEach(c => {
      // If case is NOT open, its prize is still in play
      if (!c.isOpen) {
        ranks.add(c.prize.rank);
      }
    });
    return ranks;
  }, [cases]);

  // Actions
  const handleCaseClick = async (id: number) => {
    if (status === GameStatus.GAME_OVER || isProcessing) return;

    // Selection Phase
    if (status === GameStatus.SELECT_YOUR_CASE) {
      setCases(prev => prev.map(c => c.id === id ? { ...c, isPlayerCase: true } : c));
      setPlayerCaseId(id);
      setStatus(GameStatus.PLAYING);
      return;
    }

    // Playing Phase - Opening Cases
    if (status === GameStatus.PLAYING) {
      const selectedCase = cases.find(c => c.id === id);
      if (!selectedCase || selectedCase.isOpen || selectedCase.isPlayerCase) return;

      setIsProcessing(true);

      // 1. Show Large Reveal (Closed initially)
      setRevealingCase({ ...selectedCase, isOpen: false });
      
      // Delay to create suspense
      await wait(2000);
      
      // 2. Animate Open in Reveal Modal
      setRevealingCase({ ...selectedCase, isOpen: true });

      // 3. Wait for audience to react
      await wait(3500);

      // 4. Close Reveal Modal and Update Grid Board
      setRevealingCase(null);
      
      // Mark case as open in the main grid
      const newCases = cases.map(c => c.id === id ? { ...c, isOpen: true } : c);
      setCases(newCases);
      
      const nextOpenedCount = casesOpenedThisRound + 1;
      
      // Determine if we need a Banker break
      const totalOpened = newCases.filter(c => c.isOpen).length;
      const casesRemaining = TOTAL_CASES - totalOpened; 

      // Check Game Over (Only Player Case Left)
      if (casesRemaining === 1) {
        setStatus(GameStatus.GAME_OVER);
        setIsProcessing(false);
        // Automatically open player case
        setTimeout(() => {
          setCases(prev => prev.map(c => c.isPlayerCase ? { ...c, isOpen: true } : c));
          const playerPrize = cases.find(c => c.isPlayerCase)?.prize.text;
          
          if (isHypothetical && acceptedOffer) {
              setFinalResult(
                  <div className="space-y-4">
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-yellow-500/30">
                          <div className="text-gray-400 text-sm uppercase">You Took The Deal</div>
                          <div className="text-2xl font-bold text-yellow-400">{acceptedOffer}</div>
                      </div>
                      <div className="text-xl font-bold text-white">VS</div>
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-white/30">
                          <div className="text-gray-400 text-sm uppercase">Your Case Contained</div>
                          <div className="text-2xl font-bold text-white">{playerPrize}</div>
                      </div>
                      <div className="mt-4 text-lg font-bold text-blue-300">
                          Hypothetical Game Complete
                      </div>
                  </div>
              );
          } else {
              setFinalResult(`You kept your case and won: ${playerPrize}`);
          }
        }, 1500);
        return;
      }

      // Check Banker Trigger
      if (nextOpenedCount >= CASES_TO_OPEN_PER_ROUND) {
        await wait(2500);

        setCasesOpenedThisRound(0); // Reset for next round
        setStatus(GameStatus.BANKER_OFFER);
        setIsLoadingBanker(true);
        setIsBankerModalOpen(false); // Ensure phone button shows first
        
        // Fetch AI Offer (Hypothetical or Real)
        const remainingPrizes = newCases.filter(c => !c.isOpen).map(c => c.prize);
        try {
          const offer = await getBankerOffer(remainingPrizes, selectedCase.prize, isHypothetical);
          setBankerOffer(offer);
        } catch (e) {
            console.error(e);
        } finally {
          setIsLoadingBanker(false);
        }
      } else {
        setCasesOpenedThisRound(nextOpenedCount);
      }

      setIsProcessing(false);
    }
  };

  const handleDeal = () => {
    // Instead of Game Over, enter Hypothetical Mode
    setIsHypothetical(true);
    setAcceptedOffer(bankerOffer?.offerText || "Unknown Reward");
    
    // Continue playing
    setStatus(GameStatus.PLAYING);
    setIsBankerModalOpen(false);
    setBankerOffer(null);
    setCasesOpenedThisRound(0); // Reset for next round
  };

  const handleNoDeal = () => {
    setStatus(GameStatus.PLAYING);
    setBankerOffer(null);
    setIsBankerModalOpen(false);
  };
  
  const handleHypotheticalContinue = () => {
      setStatus(GameStatus.PLAYING);
      setBankerOffer(null);
      setIsBankerModalOpen(false);
  };

  const getInstructionText = () => {
    if (status === GameStatus.SELECT_YOUR_CASE) return "Choose the case you want to keep!";
    if (status === GameStatus.PLAYING) {
       if (isProcessing && revealingCase) return "Opening Case...";
       const needed = CASES_TO_OPEN_PER_ROUND - casesOpenedThisRound;
       if (remainingPrizeRanks.size <= 2) return "Final Case! Open the last one to see the result!"; 
       return `Open ${needed} more case${needed > 1 ? 's' : ''}`;
    }
    if (status === GameStatus.BANKER_OFFER) {
        return isHypothetical ? "Hypothetical Banker Call..." : "The Banker is calling...";
    }
    if (status === GameStatus.GAME_OVER) return "Game Over";
    return "";
  };

  // Split prizes for columns
  const lowPrizes = PRIZES.slice(0, 10);
  const highPrizes = PRIZES.slice(10, 20);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col p-2 sm:p-4 overflow-hidden relative">
      
      {/* Hypothetical Mode Banner */}
      {isHypothetical && (
          <div className="absolute top-0 left-0 right-0 bg-blue-600/90 z-10 text-center py-1 border-b border-blue-400 shadow-lg">
              <span className="font-bold text-xs sm:text-sm uppercase tracking-widest text-white">
                  Hypothetical Play Mode • You Took: {acceptedOffer}
              </span>
          </div>
      )}

      {/* Header */}
      <header className={`flex justify-between items-center mb-4 border-b border-gray-700 pb-2 ${isHypothetical ? 'mt-6' : ''}`}>
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-yellow-500 tracking-wider">
            DEAL <span className="text-white text-base font-sans font-normal">OR</span> NO DEAL
          </h1>
          <p className="text-xs text-gray-400">Math Class Edition</p>
        </div>
        <div className="bg-gray-800 px-4 py-2 rounded-lg border border-gray-600">
          <span className="text-sm font-bold text-gray-300 block text-center">STATUS</span>
          <span className={`${isHypothetical ? 'text-blue-400' : 'text-yellow-400'} font-display font-bold animate-pulse`}>
              {getInstructionText()}
          </span>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 flex flex-col lg:flex-row gap-4 h-full relative">
        
        {/* Left Column (Low Prizes) */}
        <div className="hidden lg:flex flex-col justify-center w-64 shrink-0">
           <PrizeColumn prizes={lowPrizes} remainingPrizeRanks={remainingPrizeRanks} side="left" />
        </div>

        {/* Center Board (Cases) */}
        <div className="flex-1 flex flex-col items-center justify-center relative">
          
          {/* Grid of Cases */}
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 sm:gap-6 w-full max-w-4xl mx-auto p-4">
             {cases.map((caseData) => (
               <div key={caseData.id} className="flex justify-center">
                 <Case 
                   data={caseData} 
                   onClick={handleCaseClick} 
                   disabled={status === GameStatus.BANKER_OFFER || status === GameStatus.GAME_OVER || isProcessing}
                   highlight={caseData.isPlayerCase}
                 />
               </div>
             ))}
          </div>

          {/* Player Case Slot (Visual Anchor) */}
          {playerCaseId !== null && (
            <div className="mt-8 flex flex-col items-center">
              <p className="text-gray-400 text-sm uppercase tracking-widest mb-2 font-bold">Your Case</p>
              {cases.find(c => c.id === playerCaseId) && (
                 <div className="pointer-events-none transform scale-125">
                    <Case 
                      data={cases.find(c => c.id === playerCaseId)!} 
                      onClick={() => {}} 
                      disabled={true} 
                      highlight={true}
                    />
                 </div>
              )}
            </div>
          )}

           {/* Game Over Message Overlay */}
           {status === GameStatus.GAME_OVER && finalResult && (
             <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl">
               <div className="bg-gradient-to-br from-yellow-600 to-yellow-800 p-8 rounded-2xl shadow-2xl border-4 border-white text-center animate-bounce-in max-w-2xl w-full mx-4">
                 <h2 className="text-4xl font-display font-black text-white mb-4 drop-shadow-md">CONGRATULATIONS!</h2>
                 <div className="text-xl text-yellow-100 font-bold mb-6">{finalResult}</div>
                 <button 
                  onClick={startNewGame}
                  className="bg-white text-yellow-900 font-bold py-3 px-8 rounded-full shadow-lg hover:bg-gray-100 transition"
                 >
                   Play Again
                 </button>
               </div>
             </div>
           )}

        </div>

        {/* Right Column (High Prizes) */}
        <div className="hidden lg:flex flex-col justify-center w-64 shrink-0">
           <PrizeColumn prizes={highPrizes} remainingPrizeRanks={remainingPrizeRanks} side="right" />
        </div>

        {/* Mobile View for Prizes (Stacked at bottom if lg is hidden) */}
        <div className="flex lg:hidden w-full gap-2 text-[10px] overflow-x-auto pb-4">
           {/* Simplified status bar for mobile instead of full columns due to space */}
           <div className="w-full flex justify-between px-2">
             <div className="text-blue-400 font-bold">Low Prizes Left: {lowPrizes.filter(p => remainingPrizeRanks.has(p.rank)).length}</div>
             <div className="text-red-400 font-bold">High Prizes Left: {highPrizes.filter(p => remainingPrizeRanks.has(p.rank)).length}</div>
           </div>
        </div>

      </main>

      {/* Reveal Overlay */}
      {revealingCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="flex flex-col items-center">
             <div className="transform transition-all duration-700">
                <Case 
                  key={revealingCase.id}
                  data={revealingCase} 
                  onClick={() => {}} 
                  disabled={true} 
                  highlight={false}
                  size="large"
                />
             </div>
          </div>
        </div>
      )}

      {/* Call Button (Bottom Center) */}
      {(status === GameStatus.BANKER_OFFER && !isBankerModalOpen) && (
         <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50 w-full flex justify-center pointer-events-none">
            <button 
                onClick={() => setIsBankerModalOpen(true)}
                disabled={isLoadingBanker}
                className={`
                    pointer-events-auto
                    ${isHypothetical 
                        ? 'bg-blue-600 border-blue-300 shadow-[0_0_50px_rgba(37,99,235,0.8)]' 
                        : 'bg-yellow-500 border-yellow-200 shadow-[0_0_50px_rgba(234,179,8,0.8)]'} 
                    text-white font-display font-black text-lg sm:text-2xl py-4 px-12 rounded-full 
                    border-4
                    flex items-center gap-4 transition-all hover:scale-105 active:scale-95
                    ${isLoadingBanker ? 'animate-pulse cursor-wait opacity-80' : 'animate-bounce cursor-pointer'}
                `}
            >
                {isLoadingBanker ? (
                    <>
                        <span className="animate-spin text-xl sm:text-3xl">↻</span>
                        <span>{isHypothetical ? "CALCULATING HYPOTHETICAL..." : "CONNECTING TO BANKER..."}</span>
                    </>
                ) : (
                    <>
                        <span className="text-3xl sm:text-4xl">📞</span>
                        <span>{isHypothetical ? "GET HYPOTHETICAL OFFER" : "ANSWER PHONE"}</span>
                    </>
                )}
            </button>
         </div>
      )}

      {/* Banker Modal */}
      {(status === GameStatus.BANKER_OFFER && isBankerModalOpen) && (
        <BankerModal 
          offer={bankerOffer} 
          loading={false}
          onDeal={handleDeal}
          onNoDeal={handleNoDeal}
          isHypothetical={isHypothetical}
          onContinueHypothetical={handleHypotheticalContinue}
        />
      )}

    </div>
  );
};

export default App;