const fs = require("fs");
const path = require("path");

const LOG_DIR = path.join(__dirname, "..", "logs");

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function getDailyLogFilePath(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return path.join(LOG_DIR, `error-${year}-${month}-${day}.log`);
}

function logError(err, context = {}) {
  try {
    ensureLogDir();
    const now = new Date();
    const filePath = getDailyLogFilePath(now);

    const entry = [
      `[${now.toISOString()}]`,
      Object.keys(context).length > 0 ? `Context: ${JSON.stringify(context)}` : null,
      err instanceof Error ? `${err.name}: ${err.message}\n${err.stack}` : String(err),
      "------------------------------------------------------------\n",
    ]
      .filter(Boolean)
      .join("\n");

    fs.appendFile(filePath, entry, (writeErr) => {
      if (writeErr) {
        console.error("Failed to write daily error log:", writeErr);
      }
    });
  } catch (loggerErr) {
    console.error("Logger failure:", loggerErr);
  }
}

module.exports = { logError };