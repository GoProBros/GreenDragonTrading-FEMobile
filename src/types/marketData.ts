/**
 * Market Data type definitions matching backend DTOs
 */

export interface MarketSymbolDto {
  ticker: string;
  
  // Price levels
  ceilingPrice: number;
  floorPrice: number;
  referencePrice: number;
  
  // Ask (Sell orders)
  askPrice1: number;
  askVol1: number;
  askPrice2: number;
  askVol2: number;
  askPrice3: number;
  askVol3: number;
  
  // Last trade
  lastPrice: number;
  lastVol: number;
  
  // Change
  change: number;
  ratioChange: number;
  
  // Bid (Buy orders)
  bidPrice1: number;
  bidVol1: number;
  bidPrice2: number;
  bidVol2: number;
  bidPrice3: number;
  bidVol3: number;
  
  // Trading info
  totalVal: number;
  totalVol: number;
  highest: number;
  lowest: number;
  side: string;
  avgPrice: number;
  
  // Foreign trading
  priorVal: number;
  totalRoom: number;
  currentRoom: number;
  fBuyVol: number;
  fSellVol: number;
  fBuyVal: number;
  fSellVal: number;
  
  // Trading session
  tradingSession?: string;
  tradingStatus?: string;
}

export interface MarketDataUpdate {
  ticker: string;
  data: MarketSymbolDto;
  timestamp: Date;
}

/** Single matched order received from TRADE:{ticker} group via ReceiveTradeData */
export interface RecentTradeDto {
  ticker: string;
  price: number;
  volume: number;
  side: string; // B* = Mua, S*/M* = Bán, else = N
  time: string;
}
