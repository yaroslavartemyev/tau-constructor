export type BlockType =
  | 'gain'
  | 'aperiodic'
  | 'integrator'
  | 'differentiator'
  | 'oscillatory'
  | 'delay';

export interface Block {
  id: string;
  type: BlockType;
  params: Record<string, number>;
}

export interface AnalyzeResponse {
  tf_num: number[];
  tf_den: number[];
  omega: number[];
  mag_db: number[];
  phase_deg: number[];
  t: number[];
  h: number[];
}

export const BLOCK_META: Record<
  BlockType,
  { label: string; formula: string; defaults: Record<string, number>; paramLabels: Record<string, string> }
> = {
  gain: {
    label: 'Усилитель',
    formula: 'K',
    defaults: { K: 1 },
    paramLabels: { K: 'K (коэф. усиления)' },
  },
  aperiodic: {
    label: 'Апериодическое',
    formula: 'K / (Tp + 1)',
    defaults: { K: 1, T: 1 },
    paramLabels: { K: 'K', T: 'T (пост. времени)' },
  },
  integrator: {
    label: 'Интегрирующее',
    formula: 'K / p',
    defaults: { K: 1 },
    paramLabels: { K: 'K' },
  },
  differentiator: {
    label: 'Дифференцирующее',
    formula: 'K · p',
    defaults: { K: 1 },
    paramLabels: { K: 'K' },
  },
  oscillatory: {
    label: 'Колебательное',
    formula: 'K / (T²p² + 2ξTp + 1)',
    defaults: { K: 1, T: 1, xi: 0.5 },
    paramLabels: { K: 'K', T: 'T', xi: 'ξ (затухание)' },
  },
  delay: {
    label: 'Запаздывание',
    formula: 'e^(−τp)',
    defaults: { tau: 0.5 },
    paramLabels: { tau: 'τ (задержка)' },
  },
};