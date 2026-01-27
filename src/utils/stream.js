import fs from "fs";

let lastSize = 0;

export function streamNewLines(filePath, res) {
  fs.stat(filePath, (err, stats) => {
    if (err) return;

    // file rotated or truncated
    if (stats.size < lastSize) {
      lastSize = 0;
    }

    const stream = fs.createReadStream(filePath, {
      start: lastSize,
      end: stats.size,
    });

    stream.on("data", (chunk) => {
      const lines = chunk.toString().split("\n");
      lines.forEach((line) => {
        if (line.trim()) {
          res.write(`data: ${JSON.stringify(parseLog(line))}\n\n`);
        }
      });
    });

    lastSize = stats.size;
  });
}
