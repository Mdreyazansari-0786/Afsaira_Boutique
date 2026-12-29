// Loaded in front of the server in the tests and the demo (node --import).
// The Firestore emulator accepts one word, "owner", in place of a signed key.
// Everything else about the connection stays exactly as with the real database.
import { createRequire } from "node:module";

const { JWT } = createRequire(createRequire(import.meta.url).resolve("google-gax/fallback"))("google-auth-library");
JWT.prototype.getRequestMetadataAsync = async () => ({ headers: new Headers({ authorization: "Bearer owner" }) });
