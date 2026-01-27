import EventEmitter from "events";

class LogStream extends EventEmitter {
  constructor() {
    super();
    this.buffer = [];
    this.maxBuffer = 200;
  }

  push(log) {
    this.buffer.push(log);

    if (this.buffer.length > this.maxBuffer) {
      this.buffer.shift();
    }

    this.emit("log", log);
  }

  getBuffer() {
    return this.buffer;
  }
}

export const logStream = new LogStream();
