import type { Block, AnalyzeResponse } from './types';

const API_URL = 'https://tau-backend-yxnd.onrender.com';

export async function analyze(blocks: Block[]): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_URL}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ blocks }),
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export interface StabilityResponse {
  char_num: number[];
  char_den: number[];
  hurwitz_matrix: number[][];
  hurwitz_dets: number[];
  hurwitz_stable: boolean;
  mikhailov_re: number[];
  mikhailov_im: number[];
  mikhailov_omega: number[];
  mikhailov_quadrants: number;
  mikhailov_stable: boolean;
  nyquist_re: number[];
  nyquist_im: number[];
  nyquist_omega: number[];
  nyquist_encircles: boolean;
  nyquist_stable: boolean;
  verdict: string;
}

export async function stability(blocks: Block[]): Promise<StabilityResponse> {
  const res = await fetch(`${API_URL}/api/stability`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ blocks }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}
export interface StabilityResponse {
  char_num: number[];
  char_den: number[];
  hurwitz_matrix: number[][];
  hurwitz_dets: number[];
  hurwitz_stable: boolean;
  mikhailov_re: number[];
  mikhailov_im: number[];
  mikhailov_quadrants: number;
  mikhailov_stable: boolean;
  nyquist_re: number[];
  nyquist_im: number[];
  nyquist_encircles: boolean;
  nyquist_stable: boolean;
  roots_re: number[];       // NEW
  roots_im: number[];       // NEW
  verdict: string;
}
export interface SynthRequest {
  blocks: Block[];
  controller: 'P' | 'PI' | 'PID';
  kp: number;
  ki: number;
  kd: number;
}

export interface SynthResponse {
  t: number[];
  h: number[];
  omega: number[];
  mag_db: number[];
  phase_deg: number[];
  overshoot: number;
  settling_time: number;
}

export async function synthesize(req: SynthRequest): Promise<SynthResponse> {
  const res = await fetch(`${API_URL}/api/synthesize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}
export interface TrainerTask {
  type: string;
  title: string;
  description: string;
  mikhailov_re: number[];
  mikhailov_im: number[];
  nyquist_re: number[];
  nyquist_im: number[];
  correct_order: number;
  correct_stable: boolean;
  explanation: string;
}

export async function getRandomTrainerTask(): Promise<TrainerTask> {
  const res = await fetch(`${API_URL}/api/trainer/random`);
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}
export interface AutotuneRequest {
  blocks: Block[];
  controller: 'P' | 'PI' | 'PID';
  max_overshoot: number;
  max_settling: number;
}

export interface AutotuneResponse {
  kp: number;
  ki: number;
  kd: number;
  overshoot: number;
  settling_time: number;
  found: boolean;
  message: string;
}

export async function autotune(req: AutotuneRequest): Promise<AutotuneResponse> {
  const res = await fetch(`${API_URL}/api/autotune`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}