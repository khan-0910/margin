// Site lives under /margin on GitHub Pages; empty locally. Set NEXT_PUBLIC_BASE_PATH at build time.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const asset = (path: string) => `${BASE_PATH}${path}`;
