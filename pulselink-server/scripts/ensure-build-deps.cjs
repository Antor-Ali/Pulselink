const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const requiredFiles = [
  path.join(root, "node_modules", "typescript", "bin", "tsc"),
  path.join(root, "node_modules", "@types", "node", "package.json"),
];

if (requiredFiles.every((file) => fs.existsSync(file))) {
  process.exit(0);
}

console.log(
  "[prebuild] Build dependencies are missing; installing production dependencies...",
);

const result = spawnSync(
  process.platform === "win32" ? "npm.cmd" : "npm",
  ["ci", "--omit=dev", "--no-audit", "--no-fund"],
  {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  },
);

if (result.error) {
  console.error("[prebuild] Failed to start npm:", result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
