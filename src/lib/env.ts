import "server-only";
/**
 * True on a developer's machine. Any production build counts as public, so the shortcuts (the "dev" pass, /studio,
 * FAKE_NOW, the file database) stay shut unless ALLOW_LOCAL=1 is set to rehearse with `npm start`. /studio also needs it for `npm run build`. Never set it online.
 */
export const LOCAL = process.env.NODE_ENV !== "production" || (process.env.ALLOW_LOCAL === "1" && !process.env.VERCEL);
