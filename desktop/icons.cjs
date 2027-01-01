const sharp = require("sharp");
const path = require("node:path");
const icon = sharp(path.resolve(__dirname, "../src/app/icon.svg"));
Promise.all([["icon.png", 1024], ["tray.png", 36]].map(([name, size]) =>
  icon.clone().resize(size).png().toFile(path.join(__dirname, name))
)).catch(error => { console.error(error); process.exitCode = 1; });
