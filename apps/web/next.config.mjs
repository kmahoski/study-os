import { fileURLToPath } from "node:url";
export default {
  outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
  devIndicators: false,
  poweredByHeader: false,
  // Keep the reviewed repository instructions authoritative when starting dev.
  agentRules: false,
  experimental: { cpus: 2, agentUpgrade: false },
};
