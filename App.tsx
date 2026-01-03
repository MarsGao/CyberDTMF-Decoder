import React, { useState, useRef, useEffect, useCallback } from 'react';
import { KeypadValue } from './types';
import { detectDtmfTone } from './utils/audioProcessing';
import Visualizer from './components/Visualizer';
import Keypad from './components/Keypad';
import FrequencyDisplay from './components/FrequencyDisplay';
import AboutPage from './components/AboutPage';
import { Mic, MicOff, Trash2, Activity, Zap, Info, Radio } from 'lucide-react';

const FFT_SIZE = 4096; // High resolution for accurate frequency detection

// SENSITIVITY SETTINGS
const DETECTION_THRESHOLD_DB = -90; // Very sensitive absolute floor
const MIN_SNR_DB = 5; // Signal must be 5dB louder than background noise (Peak Prominence)
const DEBOUNCE_TIME = 50; // ms

const App: React.FC = () => {
  const [view, setView] = useState<'decoder' | 'about'>('decoder');
  const [isListening, setIsListening] = useState(false);
  const [detectedSequence, setDetectedSequence] = useState<KeypadValue[]>([]);
  const [activeKey, setActiveKey] = useState<KeypadValue | null>(null);
  // Debug info now tracks SNR instead of raw confidence
  const [debugInfo, setDebugInfo] = useState({ rowFreq: 0, colFreq: 0, snr: 0, maxDb: -100 });
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number>();
  
  // Debouncing refs
  const lastKeyRef = useRef<KeypadValue | null>(null);
  const keyHoldStartTimeRef = useRef<number>(0);

  const startListening = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 1
        } 
      });
      
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.2; // Slight smoothing to stabilize SNR readings
      analyser.minDecibels = -100;
      analyser.maxDecibels = -10;
      
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      sourceRef.current = source;
      
      setIsListening(true);
      detectLoop();
    } catch (err) {
      console.error("Microphone access denied:", err);
      setError("Microphone access denied. Please allow permissions.");
    }
  };

  const stopListening = () => {
    if (sourceRef.current) {
      sourceRef.current.mediaStream.getTracks().forEach(track => track.stop());
      sourceRef.current.disconnect();
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    setIsListening(false);
    setActiveKey(null);
    setDebugInfo({ rowFreq: 0, colFreq: 0, snr: 0, maxDb: -100 });
  };

  const detectLoop = useCallback(() => {
    if (!analyserRef.current || !audioContextRef.current) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Float32Array(bufferLength);
    analyserRef.current.getFloatFrequencyData(dataArray);

    const result = detectDtmfTone(
      dataArray, 
      audioContextRef.current.sampleRate, 
      FFT_SIZE,
      DETECTION_THRESHOLD_DB,
      MIN_SNR_DB
    );

    const now = Date.now();

    // Logic to prevent bouncing and ensure key is held long enough
    if (result.key) {
      // If we are seeing the same key as the "potential" candidate
      if (result.key === lastKeyRef.current) {
         const duration = now - keyHoldStartTimeRef.current;
         
         if (duration > DEBOUNCE_TIME) {
            setActiveKey(result.key);
         }
      } else {
        // New potential key
        lastKeyRef.current = result.key;
        keyHoldStartTimeRef.current = now;
      }
    } else {
      // Silence or below threshold
      if (activeKey) {
        // The key was released. Add to sequence.
        setDetectedSequence(prev => [...prev, activeKey]);
      }
      setActiveKey(null);
      lastKeyRef.current = null;
    }

    // Update debug visual info
    setDebugInfo({
      rowFreq: result.rowFreq,
      colFreq: result.colFreq,
      snr: result.snr,
      maxDb: result.maxDb
    });

    animationFrameRef.current = requestAnimationFrame(detectLoop);
  }, [activeKey]);

  useEffect(() => {
    return () => stopListening();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearSequence = () => {
      setDetectedSequence([]);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 bg-[#050505] text-slate-200 selection:bg-cyan-500 selection:text-black">
      
      {/* Header */}
      <header className="w-full max-w-5xl mb-8 border-b border-slate-800 pb-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="p-2 bg-cyan-900/30 rounded border border-cyan-800">
              <Activity className="text-cyan-400" size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-tech tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                DTMF_DECODER
              </h1>
              <p className="text-xs text-slate-500 font-mono tracking-widest">REAL-TIME SIGNAL ANALYSIS</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* View Switcher */}
            <div className="flex bg-slate-900 p-1 rounded-md border border-slate-800">
               <button 
                  onClick={() => setView('decoder')}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold font-tech transition-all ${view === 'decoder' ? 'bg-cyan-900 text-cyan-100 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
               >
                  <Radio size={14} /> DECODER
               </button>
               <button 
                  onClick={() => setView('about')}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold font-tech transition-all ${view === 'about' ? 'bg-cyan-900 text-cyan-100 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
               >
                  <Info size={14} /> PRINCIPLES
               </button>
            </div>

            {/* Mic Control - Only show relevant status on decoder page or mini status */}
            {!isListening ? (
                <button 
                    onClick={startListening}
                    className="flex items-center gap-2 px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-black font-bold rounded font-tech transition-all shadow-[0_0_15px_rgba(8,145,178,0.5)]"
                >
                    <Mic size={18} /> INITIALIZE
                </button>
            ) : (
                <button 
                    onClick={stopListening}
                    className="flex items-center gap-2 px-6 py-2 bg-red-600 hover:bg-red-500 text-black font-bold rounded font-tech transition-all shadow-[0_0_15px_rgba(220,38,38,0.5)]"
                >
                    <MicOff size={18} /> TERMINATE
                </button>
            )}
          </div>
        </div>
      </header>

      {error && (
        <div className="mb-6 px-4 py-2 bg-red-900/30 border border-red-500 text-red-200 rounded font-mono text-sm flex items-center gap-2">
            <Zap size={16} /> {error}
        </div>
      )}

      {/* Main Content Area */}
      {view === 'decoder' ? (
        <main className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-8 animate-in fade-in duration-300">
          
          {/* Left Column: Visuals & Stats */}
          <div className="md:col-span-7 flex flex-col gap-6">
              {/* Visualizer */}
              <Visualizer analyser={analyserRef.current} isListening={isListening} />
              
              {/* Detected Log */}
              <div className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-4 relative min-h-[200px] flex flex-col">
                  <div className="absolute top-0 right-0 p-2">
                      <button 
                          onClick={clearSequence}
                          className="text-slate-600 hover:text-red-400 transition-colors"
                          title="Clear Log"
                      >
                          <Trash2 size={16} />
                      </button>
                  </div>
                  <div className="text-[10px] text-slate-500 font-tech mb-2">DECODED_SEQUENCE_BUFFER</div>
                  
                  <div className="flex-1 font-mono text-3xl tracking-widest text-cyan-300 break-all leading-relaxed overflow-y-auto max-h-[200px] p-2 bg-black/40 rounded border border-slate-900 shadow-inner">
                      {detectedSequence.length === 0 ? (
                          <span className="text-slate-700 animate-pulse">WAITING_FOR_INPUT...</span>
                      ) : (
                          detectedSequence.map((char, idx) => (
                              <span key={idx} className="mr-2 hover:text-white transition-colors cursor-default">
                                  {char}
                              </span>
                          ))
                      )}
                      {/* Blinking cursor */}
                      {isListening && <span className="inline-block w-3 h-6 bg-cyan-500 align-middle ml-1 animate-pulse"></span>}
                  </div>
              </div>

              {/* Frequency Data */}
              <FrequencyDisplay 
                  rowFreq={debugInfo.rowFreq} 
                  colFreq={debugInfo.colFreq} 
                  confidence={debugInfo.snr}
                  maxDb={debugInfo.maxDb}
              />
          </div>

          {/* Right Column: Keypad Interface */}
          <div className="md:col-span-5 flex flex-col justify-start">
              <div className="mb-4 text-xs font-mono text-slate-500 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
                  STATUS: {isListening ? 'SYSTEM_ONLINE' : 'STANDBY'}
              </div>
              <Keypad activeKey={activeKey} />
              
              {/* Instructions */}
              <div className="mt-8 p-4 border-l-2 border-slate-700 text-slate-400 text-xs font-mono leading-relaxed bg-slate-900/20">
                  <strong className="text-slate-300 block mb-1">INSTRUCTIONS:</strong>
                  1. Press "INITIALIZE" to activate microphone.<br/>
                  2. Play DTMF tones (phone keypad sounds) near the mic.<br/>
                  3. Observe the matrix grid decoding the signal frequencies.<br/>
                  <span className="text-cyan-700 mt-2 block"> // System calibrated for noisy environments. High volume recommended.</span>
              </div>
          </div>

        </main>
      ) : (
        <AboutPage />
      )}

    </div>
  );
};

export default App;