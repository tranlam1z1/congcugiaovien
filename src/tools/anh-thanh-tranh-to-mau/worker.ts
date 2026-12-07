import { toLineArt } from './lineart';

export type Job = { data: Uint8ClampedArray; width: number; height: number; detail: number; thickness: number };

self.onmessage = ({ data: job }: MessageEvent<Job>) => {
  self.postMessage(toLineArt(job.data, job.width, job.height, job));
};
