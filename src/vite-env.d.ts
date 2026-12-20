/// <reference types="vite/client" />

declare module '*.prisma?raw' {
  const content: string;
  export default content;
}
