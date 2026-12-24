import { setupServer } from "msw/node";

/** The fake backend for tests. Tests add the handlers they need with
 *  `server.use(...)`; they're reset after each test. */
export const server = setupServer();
