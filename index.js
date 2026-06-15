#!/usr/bin/env node

import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { spawn } from "child_process";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Resolve readzip binary
 */
function getReadzipPath() {
  const platform = process.platform;
  const arch = process.arch;

  let folder;

  if (platform === "darwin") {
    folder = arch === "arm64"
      ? "readzip-darwin-arm64"
      : "readzip-darwin-x64";
  } else if (platform === "linux") {
    folder = "readzip-linux-x64";
  } else if (platform === "win32") {
    folder = "readzip-win32-x64.exe";
  } else {
    throw new Error(`Unsupported platform: ${platform} ${arch}`);
  }

  const basePath = path.resolve(__dirname, "..", "bin");
  const fullPath = path.join(basePath, folder);

  if (!fs.existsSync(fullPath)) {
    throw new Error(`readzip binary not found at ${fullPath}`);
  }

  return fullPath;
}

/**
 * Call readzip binary safely
 */
function readZip(filePath, offset = 1, limit = 2000) {
  const binPath = getReadzipPath();

  return new Promise((resolve, reject) => {
    const proc = spawn(binPath, [
      'read',
      filePath,
      String(offset),
      String(limit),
    ]);

    let output = "";
    let error = "";

    proc.stdout.on("data", (d) => (output += d.toString()));
    proc.stderr.on("data", (d) => (error += d.toString()));

    proc.on("error", (err) => {
      reject(err);
    });

    proc.on("close", (code) => {
      if (code === 0) resolve(output);
      else reject(new Error(error || `readzip exited with code ${code}`));
    });
  });
}

/**
 * Main read function
 */
export async function read(args) {
  const { file_path, offset = 1, limit = 2000, map = false } = args;

  try {
    const stat = await fsp.stat(file_path);

    if (stat.isDirectory()) {
      throw new Error("Cannot read a directory. Provide a file path.");
    }

    /**
     * ZIP MODE
     */
    if (map) {
      const result = await readZip(file_path, offset, limit);

      return {
        type: "SUCCESS",
        message: result,
      };
    }

    /**
     * NORMAL MODE
     */
    const content = await fsp.readFile(file_path, "utf-8");

    if (!content) {
      throw new Error("File exists but is empty");
    }

    const lines = content.split("\n");

    const startIdx = Math.max(0, offset - 1);
    const endIdx = Math.min(lines.length, startIdx + limit);

    const selected = lines.slice(startIdx, endIdx);

    const formatted = selected.map((line, i) => {
      const lineNum = startIdx + i + 1;

      const truncated =
        line.length > 2000
          ? line.slice(0, 2000) + "... [truncated]"
          : line;

      return `${lineNum}\t${truncated}`;
    });

    return {
      type: "SUCCESS",
      message: formatted.join("\n"),
    };
  } catch (err) {
    return {
      type: "FAILURE",
      message: `Read error: ${err.message}`,
    };
  }
}

/**
 * CLI entry
 */
async function main() {
  const args = process.argv.slice(2);

  const file_path = args[0];
  const map = args.includes("--map");

  if (!file_path) {
    console.error("Usage: node index.js <file> [--map]");
    process.exit(1);
  }

  const result = await read({
    file_path,
    map,
    offset: 1,
    limit: 10,
  });

  console.log(result.message);
}

main();