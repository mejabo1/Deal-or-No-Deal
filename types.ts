export interface Prize {
  rank: number; // 1 to 20
  text: string;
}

export interface CaseData {
  id: number; // The number on the outside of the case (1-20)
  prize: Prize; // The content inside
  isOpen: boolean;
  isPlayerCase: boolean;
}

export enum GameStatus {
  SELECT_YOUR_CASE = 'SELECT_YOUR_CASE',
  PLAYING = 'PLAYING', // Opening cases
  BANKER_OFFER = 'BANKER_OFFER',
  GAME_OVER = 'GAME_OVER'
}

export interface BankerResponse {
  offerText: string;
  commentary: string;
}
