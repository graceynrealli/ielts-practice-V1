import { createInterface } from "node:readline";
import { hashPassword, passwordIssue } from "../auth/password-hash";

const USAGE = "Usage: node dist/cli/admin.js hash   (password is read from the terminal, or from stdin when piped)";

const readHidden = (prompt: string): Promise<string> =>
  new Promise((resolve) => {
    process.stderr.write(prompt);
    const rl = createInterface({ input: process.stdin, terminal: false });
    rl.once("line", (line) => {
      resolve(line);
      rl.close();
    });
    rl.once("close", () => resolve(""));
  });

/** Reads without echo on a terminal; plain line from stdin when piped. */
const readPassword = async (): Promise<string> => {
  if (!process.stdin.isTTY) return readHidden("");
  const stdin = process.stdin;
  process.stderr.write("Mật khẩu (không hiện khi gõ): ");
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve) => {
    let value = "";
    const onData = (chunk: Buffer): void => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\r" || char === "\n" || char === "\u0004") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stderr.write("\n");
          return resolve(value);
        }
        if (char === "\u0003") process.exit(130);
        if (char === "\u007f") value = value.slice(0, -1);
        else value += char;
      }
    };
    stdin.on("data", onData);
  });
};

/** `hash` prints a hash to paste into ADMIN_PASSWORD_HASH. The password itself is never printed or stored. */
const run = async (): Promise<void> => {
  if (process.argv[2] !== "hash") {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const password = await readPassword();
  const issue = passwordIssue(password);
  if (issue) {
    console.error(issue);
    process.exitCode = 1;
    return;
  }
  console.log(await hashPassword(password));
};

void run();
