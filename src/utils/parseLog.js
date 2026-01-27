export function parseLog(line) {
  return {
    raw: line,
    timestamp: line.match(/\[(.*?)\]/)?.[1] || null,
    level: line.includes("ERROR")
      ? "error"
      : line.includes("WARN")
      ? "warn"
      : "info",
    message: line.replace(/\[.*?\]\s\w+:\s/, ""),
  };
}
