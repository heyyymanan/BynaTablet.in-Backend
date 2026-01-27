import fs from "fs";
import { parseLog } from "./parselog.js";

export function sendLastLines(filePath, lines = 100, res) {
  if (!fs.existsSync(filePath)) return;

  const data = fs.readFileSync(filePath, "utf8");
  const lastLines = data.split("\n").slice(-lines);

  lastLines.forEach((line) => {
    if (line.trim()) {
      res.write(`data: ${JSON.stringify(parseLog(line))}\n\n`);
    }
  });
}
