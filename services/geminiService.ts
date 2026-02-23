import { GoogleGenAI, Type } from "@google/genai";
import { Prize, BankerResponse } from '../types';

export const getBankerOffer = async (
  remainingPrizes: Prize[],
  lastRemovedPrize: Prize | null,
  isHypothetical: boolean = false
): Promise<BankerResponse> => {
  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      // Initialize Gemini client inside the function to ensure it uses the latest env/key state if it changes
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      const remainingText = remainingPrizes.map(p => `${p.rank}. ${p.text}`).join(", ");
      
      let prompt = `
        You are The Banker in a classroom version of "Deal or No Deal".
        The students are playing for rewards ranging from "Nothing" to a "Pizza Pi Party".
        The last prize removed from the board was: ${lastRemovedPrize ? lastRemovedPrize.text : 'None'}.
        
        Here are the remaining prizes in play:
        ${remainingText}
      `;

      if (isHypothetical) {
        prompt += `
          The player has ALREADY accepted a deal and sold their case. They are now playing "Hypothetically" to see what would have happened.
          Your goal is to offer a "Hypothetical Deal" based on the remaining prizes.
          
          IMPORTANT: Make this hypothetical offer HIGHER than what the actual offer would typically be. 
          Be generous. Show them what they could have won if they stayed in the game. Inflate the value to induce regret if there are still good prizes on the board.
          
          Since they already sold, your commentary should be teasing regarding the high offer, e.g., "Look at what you walked away from!" or "I'm feeling very generous now that you're out."
        `;
      } else {
        prompt += `
          Your goal is to offer a "Deal". This deal should be a consolidated reward that is a fair trade-off based on the average value of the items left. 
          For example, if high prizes like Pizza Party remain, offer something good like "15 mins free time". If only bad prizes remain, offer something small like "1 bonus point".
          
          Be witty, slightly mysterious, and math-focused (e.g., mention probability, odds, or calculation).
        `;
      }

      prompt += ` Return the response in JSON format.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              offerText: {
                type: Type.STRING,
                description: 'The specific reward you are offering (e.g. "7 Minutes of Free Time"). Keep it short.',
              },
              commentary: {
                type: Type.STRING,
                description: 'Your witty commentary to the class.',
              },
            },
            required: ["offerText", "commentary"],
          },
        },
      });

      if (response.text) {
        return JSON.parse(response.text) as BankerResponse;
      }
      
      throw new Error("No response text received from Gemini");

    } catch (error) {
      console.warn(`Gemini Banker Error (Attempt ${attempt + 1}/${maxRetries}):`, error);
      attempt++;
      
      if (attempt < maxRetries) {
        // Simple backoff
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }
    }
  }

  // Fallback if AI fails after retries
  console.log("Using fallback Banker logic due to AI errors.");
  
  let avgRank = remainingPrizes.reduce((sum, p) => sum + p.rank, 0) / remainingPrizes.length;
  
  // Inflate rank for hypothetical fallback to match the "Higher Offer" requirement
  if (isHypothetical) {
      avgRank = Math.min(20, avgRank * 1.3);
  }

  let fallbackOffer = "Mystery Prize";
  if (avgRank < 5) fallbackOffer = "1 Bonus Point";
  else if (avgRank < 10) fallbackOffer = "3 Minutes Free Time";
  else if (avgRank < 15) fallbackOffer = "Choose Music";
  else fallbackOffer = "Double Homework Pass";

  return {
    offerText: fallbackOffer,
    commentary: isHypothetical 
      ? "I'm offering way more than before! Look at what you missed!" 
      : "The algorithm is crunching the numbers... The odds are shifting."
  };
};