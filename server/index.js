// Starts the web server: `npm start` (or `npm run dev` to restart automatically when you edit a file).
const path = require("path");

// Load the settings (database login, port, ...) from the .env file in the project folder.
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const { createApp } = require("./app");
const db = require("./db");

const port = Number(process.env.PORT) || 3000;

const server = createApp().listen(port, () => {
  console.log(`EAC Cavite enrollment system running at http://localhost:${port}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use. Stop the other server or set a different PORT in .env.`);
    process.exit(1);
  }
  throw err;
});

// Check the database connection right away, so a wrong .env setting is easy to spot.
db.pool
  .query("SELECT 1")
  .then(() => console.log(`Connected to MySQL database "${db.config.database}".`))
  .catch((err) => {
    console.error(`Could not connect to MySQL: ${db.describeError(err)}`);
    console.error("Check that MySQL is running and that the DB_ settings in your .env file are correct.");
  });
