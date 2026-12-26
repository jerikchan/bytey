import { local } from "../tests/local.ts";
const { mf, base } = await local();
console.log("Bytey local", base);
for (const sig of ["SIGINT", "SIGTERM"])
  process.once(sig, async () => {
    await mf.dispose();
    process.exit(0);
  });
