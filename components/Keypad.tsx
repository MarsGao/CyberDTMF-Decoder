import React from 'react';
import { KeypadValue, KEYPAD_GRID } from '../types';

interface KeypadProps {
  activeKey: KeypadValue | null;
}

const Keypad: React.FC<KeypadProps> = ({ activeKey }) => {
  return (
    <div className="relative p-6 border-2 border-slate-800 bg-slate-950/50 rounded-xl shadow-2xl backdrop-blur-sm">
      <div className="absolute -top-3 left-4 bg-[#050505] px-2 text-xs font-tech text-slate-500 tracking-widest">
        DTMF_MATRIX_GRID
      </div>
      
      {/* Decorative corners */}
      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-500 rounded-tl-lg"></div>
      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-500 rounded-tr-lg"></div>
      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-500 rounded-bl-lg"></div>
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-500 rounded-br-lg"></div>

      <div className="grid grid-cols-4 gap-4">
        {KEYPAD_GRID.flat().map((key) => {
          const isActive = activeKey === key;
          
          return (
            <div
              key={key}
              className={`
                relative h-16 w-16 flex items-center justify-center rounded-md font-tech text-xl font-bold transition-all duration-100
                ${isActive 
                  ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.8)] scale-110 border-cyan-300' 
                  : 'bg-slate-900 border border-slate-700 text-slate-400 shadow-inner'
                }
              `}
            >
              {key}
              {isActive && (
                 <div className="absolute inset-0 border-2 border-white rounded-md animate-ping opacity-75"></div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Keypad;