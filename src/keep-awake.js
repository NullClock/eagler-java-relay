import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export function keepWindowsAwake(server) {
  if (process.platform !== "win32" || process.env.RELAY_KEEP_AWAKE === "0") return;
  const powershell = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const helper = spawn(powershell, [
    "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File",
    fileURLToPath(new URL("../scripts/keep-awake.ps1", import.meta.url)),
  ], { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
  let stopped = false;
  let ready = false;
  let output = "";
  const onExit = () => helper.kill();
  const stop = () => {
    stopped = true;
    helper.stdin.end();
  };
  helper.stdin.on("error", () => {});
  helper.stdout.on("data", data => {
    output += data.toString();
    if (!ready && output.includes("READY")) {
      ready = true;
      console.log("Windows full-awake enabled while the relay runs (sleep, display timeout, and normal idle lock prevented).");
    }
  });
  let errorOutput = "";
  helper.stderr.on("data", data => { errorOutput = (errorOutput + data.toString()).slice(-2000); });
  helper.on("error", error => console.warn(`Could not enable Windows keep-awake: ${error.message}`));
  helper.once("exit", code => {
    process.off("exit", onExit);
    server.off("close", stop);
    if (!stopped) console.warn(`Windows keep-awake helper stopped (code ${code}). ${errorOutput.trim()}`);
  });
  server.once("close", stop);
  process.once("exit", onExit);
  // The helper must not keep Node alive after the relay has stopped.
  helper.unref();
  helper.stdin.unref();
  helper.stdout.unref();
  helper.stderr.unref();
}
