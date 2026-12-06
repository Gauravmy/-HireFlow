const fs = require("node:fs");
const path = require("node:path");
const databasePath = path.resolve(process.cwd(), "prisma", "dev.db");
fs.mkdirSync(path.dirname(databasePath), { recursive: true });
if (!fs.existsSync(databasePath))
  fs.writeFileSync(databasePath, Buffer.alloc(0));
