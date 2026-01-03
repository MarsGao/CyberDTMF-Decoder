export type KeypadValue = '1' | '2' | '3' | 'A' | '4' | '5' | '6' | 'B' | '7' | '8' | '9' | 'C' | '*' | '0' | '#' | 'D';

export interface DtmfMapping {
  rowFreq: number;
  colFreq: number;
  value: KeypadValue;
}

export interface DetectionState {
  isListening: boolean;
  detectedSequence: KeypadValue[];
  currentKey: KeypadValue | null;
  history: string[]; // For storing past complete sequences if needed
}

export const LOW_FREQUENCIES = [697, 770, 852, 941];
export const HIGH_FREQUENCIES = [1209, 1336, 1477, 1633];

export const KEYPAD_GRID: KeypadValue[][] = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D']
];