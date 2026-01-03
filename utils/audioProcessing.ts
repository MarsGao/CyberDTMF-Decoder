import { KeypadValue, LOW_FREQUENCIES, HIGH_FREQUENCIES } from '../types';

/**
 * Calculates the FFT bin index for a given frequency.
 */
export const getBinIndex = (frequency: number, sampleRate: number, fftSize: number): number => {
  return Math.round((frequency * fftSize) / sampleRate);
};

interface FrequencyAnalysis {
  frequency: number;
  magnitude: number;
  snr: number;
}

/**
 * Analyzes a specific frequency to determine its absolute magnitude and its
 * Signal-to-Noise Ratio (SNR) relative to surrounding frequencies.
 */
const analyzeFrequencyStats = (
  targetFreq: number,
  frequencyData: Float32Array,
  sampleRate: number,
  fftSize: number
): FrequencyAnalysis => {
  const binIndex = getBinIndex(targetFreq, sampleRate, fftSize);
  
  // 1. Find Peak Signal (Search window +/- 3 bins to catch off-pitch tones)
  // ~3 bins at 48kHz/4096 is approx +/- 35Hz range.
  let signalMag = -Infinity;
  const signalWindow = 3;
  
  for (let i = -signalWindow; i <= signalWindow; i++) {
    const idx = binIndex + i;
    if (idx >= 0 && idx < frequencyData.length) {
      if (frequencyData[idx] > signalMag) {
        signalMag = frequencyData[idx];
      }
    }
  }

  // 2. Calculate Noise Floor (Sample bins further away to estimate background)
  // We look at bins +/- 5 to +/- 10 away from center.
  let noiseSum = 0;
  let noiseCount = 0;
  const noiseStart = 5;
  const noiseEnd = 12;

  // Lower neighbors
  for (let i = noiseStart; i <= noiseEnd; i++) {
    const leftIdx = binIndex - i;
    if (leftIdx >= 0 && leftIdx < frequencyData.length) {
      noiseSum += frequencyData[leftIdx];
      noiseCount++;
    }
    
    const rightIdx = binIndex + i;
    if (rightIdx >= 0 && rightIdx < frequencyData.length) {
      noiseSum += frequencyData[rightIdx];
      noiseCount++;
    }
  }

  const avgNoise = noiseCount > 0 ? noiseSum / noiseCount : -100;
  const snr = signalMag - avgNoise;

  return {
    frequency: targetFreq,
    magnitude: signalMag,
    snr: snr
  };
};

interface DetectionResult {
  key: KeypadValue | null;
  confidence: number;
  rowFreq: number;
  colFreq: number;
  maxDb: number;
  snr: number;
}

/**
 * Analyzes the current frequency snapshot to detect DTMF tones using SNR.
 */
export const detectDtmfTone = (
  frequencyData: Float32Array,
  sampleRate: number,
  fftSize: number,
  minMagnitudeDb: number = -85, // Absolute minimum volume
  minSnrDb: number = 4.0        // Minimum "spike" prominence over noise
): DetectionResult => {
  
  // Find the best candidate for the Low Frequency Group (Rows)
  let bestLow: FrequencyAnalysis | null = null;
  
  for (const freq of LOW_FREQUENCIES) {
    const analysis = analyzeFrequencyStats(freq, frequencyData, sampleRate, fftSize);
    // Logic: Must meet absolute threshold AND be the "clearest" tone found so far
    if (analysis.magnitude > minMagnitudeDb && analysis.snr > minSnrDb) {
      if (!bestLow || analysis.snr > bestLow.snr) {
        bestLow = analysis;
      }
    }
  }

  // Find the best candidate for the High Frequency Group (Cols)
  let bestHigh: FrequencyAnalysis | null = null;
  
  for (const freq of HIGH_FREQUENCIES) {
    const analysis = analyzeFrequencyStats(freq, frequencyData, sampleRate, fftSize);
    if (analysis.magnitude > minMagnitudeDb && analysis.snr > minSnrDb) {
      if (!bestHigh || analysis.snr > bestHigh.snr) {
        bestHigh = analysis;
      }
    }
  }

  // If we don't have both a valid row and a valid column, return nothing
  if (!bestLow || !bestHigh) {
    return { 
        key: null, 
        confidence: 0, 
        rowFreq: bestLow?.frequency || 0, 
        colFreq: bestHigh?.frequency || 0,
        maxDb: Math.max(bestLow?.magnitude || -100, bestHigh?.magnitude || -100),
        snr: Math.max(bestLow?.snr || 0, bestHigh?.snr || 0)
    };
  }

  // Match the frequencies to a key
  let detectedKey: KeypadValue | null = null;
  const r = bestLow.frequency;
  const c = bestHigh.frequency;

  // Use approximate matching via list index to be cleaner, 
  // or explicit mapping like below for clarity.
  
  if (r === 697) {
    if (c === 1209) detectedKey = '1';
    else if (c === 1336) detectedKey = '2';
    else if (c === 1477) detectedKey = '3';
    else if (c === 1633) detectedKey = 'A';
  } else if (r === 770) {
    if (c === 1209) detectedKey = '4';
    else if (c === 1336) detectedKey = '5';
    else if (c === 1477) detectedKey = '6';
    else if (c === 1633) detectedKey = 'B';
  } else if (r === 852) {
    if (c === 1209) detectedKey = '7';
    else if (c === 1336) detectedKey = '8';
    else if (c === 1477) detectedKey = '9';
    else if (c === 1633) detectedKey = 'C';
  } else if (r === 941) {
    if (c === 1209) detectedKey = '*';
    else if (c === 1336) detectedKey = '0';
    else if (c === 1477) detectedKey = '#';
    else if (c === 1633) detectedKey = 'D';
  }

  const avgSnr = (bestLow.snr + bestHigh.snr) / 2;

  return {
    key: detectedKey,
    confidence: avgSnr, // Return SNR as confidence metric now
    rowFreq: r,
    colFreq: c,
    maxDb: Math.max(bestLow.magnitude, bestHigh.magnitude),
    snr: avgSnr
  };
};