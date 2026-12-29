import { z } from "zod";

/**
 * Import zod from here. Without this setting it tries out "new Function", which
 * our security policy blocks and the browser then reports as a problem.
 */
z.config({ jitless: true });

export { z };
