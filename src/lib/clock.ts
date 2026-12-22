import "server-only";
import { LOCAL } from "./env";
/** On your machine, FAKE_NOW=2027-01-05T06:00:00Z starts the clock there, to rehearse launch night. */
const fake = LOCAL && process.env.FAKE_NOW ? Date.parse(process.env.FAKE_NOW) - Date.now() : 0;
export const now = () => Date.now() + fake;
