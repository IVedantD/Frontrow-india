import { spawn } from "node:child_process";

const isWin = process.platform === "win32";
const npm = isWin ? "npm.cmd" : "npm";

const procs = [
  spawn(npm, ["run", "dev"], { cwd: "backend", stdio: "inherit", shell: isWin }),
  spawn(npm, ["run", "dev"], { cwd: "frontend", stdio: "inherit", shell: isWin }),
];

function shutdown() {
  for (const p of procs) {
    if (!p.killed) p.kill();
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

