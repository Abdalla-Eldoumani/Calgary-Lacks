import { useState, useRef, useEffect, useCallback } from 'react';
import { SliderProps } from '../../types';

interface Lot {
  volume: number;
  startingPrice: number;
}

interface BidEntry {
  bidder: string;
  amount: number;
  timestamp: number;
}

const BOT_NAMES = ['VolumeHog_99', 'BargainHunter', 'ChaosAgent'];

function createLot(): Lot {
  const volume = (Math.floor(Math.random() * 20) + 1) * 5; // 5-100 in steps of 5
  const startingPrice = volume <= 40 ? 50 : volume <= 70 ? 200 : 500;
  return { volume, startingPrice };
}

function botBid(botName: string, currentBid: number, lotVolume: number): number | null {
  const willBid = Math.random();
  if (botName === 'VolumeHog_99') {
    // Aggressive: almost always bids, especially on high volumes
    if (willBid < 0.7 || lotVolume > 60) {
      return currentBid + (50 + Math.floor(Math.random() * 3) * 50);
    }
  } else if (botName === 'BargainHunter') {
    // Patient: only bids small on cheap lots
    if (lotVolume <= 50 && willBid < 0.4) {
      return currentBid + 50;
    }
  } else {
    // ChaosAgent: random amounts, random timing
    if (willBid < 0.5) {
      return currentBid + (Math.floor(Math.random() * 4) + 1) * 50;
    }
  }
  return null;
}

export function AuctionSlider({ volume, onVolumeChange }: SliderProps) {
  const [coins, setCoins] = useState(1000);
  const [lot, setLot] = useState<Lot>(() => createLot());
  const [highBid, setHighBid] = useState(0);
  const [highBidder, setHighBidder] = useState('');
  const [log, setLog] = useState<BidEntry[]>([]);
  const [auctionActive, setAuctionActive] = useState(true);
  const [result, setResult] = useState('');
  const [lotNumber, setLotNumber] = useState(1);
  const timeSinceLastBidRef = useRef(0);
  const botIntervalsRef = useRef<number[]>([]);
  const tickRef = useRef(0);
  const coinsRef = useRef(coins);
  const highBidRef = useRef(0);
  const highBidderRef = useRef('');
  const lotRef = useRef(lot);
  coinsRef.current = coins;
  highBidRef.current = highBid;
  highBidderRef.current = highBidder;
  lotRef.current = lot;
  const logRef = useRef(log);
  logRef.current = log;

  const addLogEntry = useCallback((bidder: string, amount: number) => {
    const entry: BidEntry = { bidder, amount, timestamp: Date.now() };
    setLog(prev => [...prev.slice(-20), entry]);
  }, []);

  const closeLot = useCallback(() => {
    setAuctionActive(false);
    botIntervalsRef.current.forEach(clearInterval);
    clearInterval(tickRef.current);

    if (highBidderRef.current === 'You') {
      // Troll: 30% chance of "transaction error" — coins gone, volume unchanged
      if (Math.random() < 0.3) {
        setResult(`Transaction error. ${highBidRef.current} VC deducted. Volume unchanged. We apologize for the inconvenience.`);
      } else {
        onVolumeChange(lotRef.current.volume);
        setResult(`You won volume ${lotRef.current.volume}% for ${highBidRef.current} VC!`);
      }
    } else if (highBidderRef.current) {
      setResult(`${highBidderRef.current} won. Your volume stays at ${volume}%.`);
    } else {
      setResult('No bids. Lot withdrawn.');
    }
  }, [onVolumeChange, volume]);

  const startAuction = useCallback(() => {
    const newLot = createLot();
    setLot(newLot);
    lotRef.current = newLot;
    setHighBid(newLot.startingPrice);
    highBidRef.current = newLot.startingPrice;
    setHighBidder('');
    highBidderRef.current = '';
    setAuctionActive(true);
    setResult('');
    setLog([]);
    timeSinceLastBidRef.current = 0;
    setLotNumber(prev => prev + 1);

    addLogEntry('AUCTIONEER', newLot.startingPrice);

    // Bot bidding intervals
    const intervals = BOT_NAMES.map(name => {
      const delay = 1000 + Math.random() * 2000;
      return window.setInterval(() => {
        const bid = botBid(name, highBidRef.current, lotRef.current.volume);
        if (bid !== null) {
          highBidRef.current = bid;
          highBidderRef.current = name;
          setHighBid(bid);
          setHighBidder(name);
          addLogEntry(name, bid);
          timeSinceLastBidRef.current = 0;
        }
      }, delay);
    });
    botIntervalsRef.current = intervals;

    // Timeout ticker
    tickRef.current = window.setInterval(() => {
      timeSinceLastBidRef.current += 1;
      if (timeSinceLastBidRef.current >= 8) {
        closeLot();
      }
    }, 1000);
  }, [addLogEntry, closeLot]);

  const handleBid = useCallback((increment: number) => {
    const newBid = highBidRef.current + increment;
    if (coinsRef.current < newBid) return;

    highBidRef.current = newBid;
    highBidderRef.current = 'You';
    setHighBid(newBid);
    setHighBidder('You');
    addLogEntry('You', newBid);
    timeSinceLastBidRef.current = 0;
  }, [addLogEntry]);

  // Start first auction
  useEffect(() => {
    startAuction();
    return () => {
      botIntervalsRef.current.forEach(clearInterval);
      clearInterval(tickRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Deduct coins when winning
  const handleNextLot = useCallback(() => {
    if (highBidder === 'You') {
      setCoins(prev => Math.max(0, prev - highBid));
    }
    startAuction();
  }, [highBidder, highBid, startAuction]);

  const broke = coins <= 0;

  return (
    <div
      className="w-full h-full flex flex-col gap-2 p-3 rounded font-mono text-xs"
      style={{ backgroundColor: '#0a0a0a', color: '#d4d4d4', minHeight: '280px' }}
    >
      {/* Header */}
      <div className="flex justify-between items-center">
        <span style={{ color: '#22C55E' }}>LOT #{lotNumber}: Volume {lot.volume}%</span>
        <span style={{ color: coins < 200 ? '#EF4444' : '#EAB308' }}>
          Balance: {coins} VC
        </span>
      </div>

      {/* Current bid */}
      <div className="text-center py-1">
        <p className="text-lg font-bold" style={{ color: '#EAB308' }}>{highBid} VC</p>
        <p className="text-xs" style={{ color: '#6B7280' }}>
          {highBidder ? `Leading: ${highBidder}` : 'Opening bid'}
        </p>
      </div>

      {/* Bid log */}
      <div
        className="flex-1 overflow-y-auto border rounded px-2 py-1"
        style={{ borderColor: '#333', maxHeight: '100px', minHeight: '60px' }}
      >
        {log.map((entry, i) => (
          <p key={i} style={{ color: entry.bidder === 'You' ? '#22C55E' : entry.bidder === 'AUCTIONEER' ? '#EAB308' : '#9CA3AF' }}>
            {entry.bidder === 'AUCTIONEER'
              ? `Opening bid: ${entry.amount} VC`
              : `${entry.bidder} bids ${entry.amount} VC`}
          </p>
        ))}
      </div>

      {/* Buttons */}
      {auctionActive && !broke ? (
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => handleBid(50)}
            className="px-3 py-1 rounded font-bold"
            style={{ backgroundColor: '#166534', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            Bid +50
          </button>
          <button
            onClick={() => handleBid(100)}
            className="px-3 py-1 rounded font-bold"
            style={{ backgroundColor: '#166534', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            Bid +100
          </button>
        </div>
      ) : (
        <div className="text-center">
          <p style={{ color: broke ? '#EF4444' : '#22C55E' }} className="mb-1">
            {broke ? `Out of VolumeCoins. Final volume: ${volume}%.` : result}
          </p>
          {!broke && (
            <button
              onClick={handleNextLot}
              className="px-3 py-1 rounded text-xs"
              style={{ backgroundColor: '#333', color: '#fff', border: 'none', cursor: 'pointer' }}
            >
              Next Lot
            </button>
          )}
        </div>
      )}
    </div>
  );
}
