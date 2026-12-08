const fs = require("fs");
const path = require("path");

fs.copyFileSync(
  path.join(__dirname, "..", "userscript", "fivehearts.user.js"),
  path.join(__dirname, "fivehearts.js"),
);
