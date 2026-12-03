// Orientation Guide & FAQs API (Fig 8), by Jess Lugo. Anyone may read it.
//   GET /api/orientation?category=office|policy|faq&q=search+text
// Answers with a list of items: { id, category, title, body, location, hours,
// audience: ["new", ...], keywords }. Hidden items are left out.
// (Moved here from src/routes/. The database query is now in server/models/orientation.js.)
const express = require("express");

function createOrientationRouter({ orientation }) {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const { category, q } = req.query;
    const items = await orientation.listItems({ category, q: typeof q === "string" ? q : undefined });
    res.json(items.map(({ sort_order, is_active, ...item }) => item));
  });

  return router;
}

module.exports = { createOrientationRouter };
