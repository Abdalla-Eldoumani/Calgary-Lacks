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

function createLot(inflation: number): Lot {
  const volume = (Math.floor(Math.random() * 20) + 1) * 5;
  const basePrice = volume <= 40 ? 50 : volume <= 70 ? 200 : 500;
  return { volume, startingPrice: Math.round(basePrice * inflation) };
}

function botBid(
  botName: string,
  currentBid: number,
  lotVolume: number,
  timeSinceLastBid: number,
  inflation: number,
): number | null {
  const willBid = Math.random();

  if (botName === 'VolumeHog_99') {
    // SNIPER: waits silently until 2s before close, then outbids
    if (timeSinceLastBid >= 3) {
      return currentBid + Math.round(50 * inflation);
    }
    return null; // Silent until snipe window
  } else if (botName === 'BargainHunter') {
    if (lotVolume <= 50 && willBid < 0.4) {
      return currentBid + Math.round(50 * inflation);
    }
  } else {
    // ChaosAgent: faster, more aggressive
    if (willBid < 0.6) {
      return currentBid + Math.round((Math.floor(Math.random() * 4) + 1) * 50 * inflation);
    }
  }
  return null;
}

export function AuctionSlider({ volume, onVolumeChange }: SliderProps) {
  const [coins, setCoins] = useState(1000);
  const inflationRef = useRef(1);
  const [lot, setLot] = useState<Lot>(() => createLot(1));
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
      // 30% transaction error (coins gone, volume unchanged)
      if (Math.random() < 0.3) {
        setResult(`Transaction error. ${highBidRef.current} VC deducted. Volume unchanged. We apologize for the inconvenience.`);
        // Still deduct coins + processing fee
        const fee = Math.round(highBidRef.current * 0.2);
        setCoins(prev => Math.max(0, prev - highBidRef.current - fee));
      } else {
        // Processing fee on top
        const fee = Math.round(highBidRef.current * 0.2);
        const totalCost = highBidRef.current + fee;
        onVolumeChange(lotRef.current.volume);
        setResult(`Won volume ${lotRef.current.volume}% for ${highBidRef.current} VC + ${fee} VC processing fee = ${totalCost} VC total`);
        setCoins(prev => Math.max(0, prev - totalCost));
      }
    } else if (highBidderRef.current) {
      setResult(`${highBidderRef.current} won. Your volume stays at ${volume}%.`);
    } else {
      setResult('No bids. Lot withdrawn.');
    }
  }, [onVolumeChange, volume]);

  const startAuction = useCallback(() => {
    const newLot = createLot(inflationRef.current);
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

    // Bot bidding — faster intervals (0.5-1.5s instead of 1-3s)
    const intervals = BOT_NAMES.map(name => {
      const delay = 500 + Math.random() * 1000;
      return window.setInterval(() => {
        const bid = botBid(
          name,
          highBidRef.current,
          lotRef.current.volume,
          timeSinceLastBidRef.current,
          inflationRef.current,
        );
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

    // Faster timeout (5s instead of 8s)
    tickRef.current = window.setInterval(() => {
      timeSinceLastBidRef.current += 1;
      if (timeSinceLastBidRef.current >= 5) {
        closeLot();
      }
    }, 1000);
  }, [addLogEntry, closeLot]);

  const handleBid = useCallback((increment: number) => {
    const inflatedIncrement = Math.round(increment * inflationRef.current);
    const newBid = highBidRef.current + inflatedIncrement;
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

  const handleNextLot = useCallback(() => {
    // Hyperinflation: 1.5x after each lot
    inflationRef.current *= 1.5;
    startAuction();
  }, [startAuction]);

  const broke = coins <= 0;
  const bidIncrement50 = Math.round(50 * inflationRef.current);
  const bidIncrement100 = Math.round(100 * inflationRef.current);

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

      {/* Inflation warning */}
      {inflationRef.current > 1 && (
        <p className="text-center" style={{ color: '#FF6600', fontSize: '9px' }}>
          Inflation: {inflationRef.current.toFixed(1)}x | +20% processing fee on wins
        </p>
      )}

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
            Bid +{bidIncrement50}
          </button>
          <button
            onClick={() => handleBid(100)}
            className="px-3 py-1 rounded font-bold"
            style={{ backgroundColor: '#166534', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            Bid +{bidIncrement100}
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
