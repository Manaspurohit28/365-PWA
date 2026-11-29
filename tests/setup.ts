import "fake-indexeddb/auto";

// Polyfill global fetch or crypto if needed
if (!globalThis.crypto) {
  const nodeCrypto = require("crypto");
  globalThis.crypto = nodeCrypto.webcrypto;
}
