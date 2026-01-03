import React from 'react';

interface FrequencyDisplayProps {
  rowFreq: number;
  colFreq: number;
  confidence: number; // This is now SNR
  maxDb?: number;
}

const FrequencyDisplay: React.FC<FrequencyDisplayProps> = ({ rowFreq, colFreq, confidence, maxDb = -100 }) => {
  // Normalize SNR for display width. 
  // SNR of 0dB is bad, 20dB is excellent.
  const snrVal = Math.max(0, confidence);
  const signalStrength = Math.min((snrVal / 25) * 100, 100);
  
  // Format maxDb for display
  const dbDisplay = maxDb > -Infinity ? maxDb.toFixed(1) : '-INF';

  return (
    <div className="grid grid-cols-2 gap-4 w-full">
      <div className="border border-slate-800 bg-slate-900/50 p-3 rounded">
        <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Low Band (Row)</div>
        <div className="text-2xl font-mono text-cyan-400">
          {rowFreq > 0 ? `${rowFreq} Hz` : '---'}
        </div>
      </div>
      <div className="border border-slate-800 bg-slate-900/50 p-3 rounded">
        <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">High Band (Col)</div>
        <div className="text-2xl font-mono text-cyan-400">
          {colFreq > 0 ? `${colFreq} Hz` : '---'}
        </div>
      </div>
      
      {/* Signal Strength Bar */}
      <div className="col-span-2 mt-2">
         <div className="flex justify-between text-[10px] text-slate-600 mb-1">
            <span>PEAK_SNR ({confidence.toFixed(1)} dB) | VOL: {dbDisplay}dB</span>
            <span>{Math.round(signalStrength)}%</span>
         </div>
         <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden relative">
            {/* Threshold Marker approx at 5dB (20% of 25dB scale) */}
            <div className="absolute top-0 bottom-0 w-[2px] bg-red-500/50 z-10" style={{ left: '20%' }} title="Threshold"></div>
            
            <div 
                className={`h-full transition-all duration-100 ease-out ${snrVal > 5 ? 'bg-gradient-to-r from-cyan-900 via-cyan-500 to-white' : 'bg-slate-700'}`}
                style={{ width: `${signalStrength}%` }}
            ></div>
         </div>
      </div>
    </div>
  );
};

export default FrequencyDisplay;