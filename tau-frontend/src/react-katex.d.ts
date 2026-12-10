declare module 'react-katex' {
  import { ReactNode } from 'react';
  export const InlineMath: (props: { math: string }) => ReactNode;
  export const BlockMath: (props: { math: string }) => ReactNode;
}