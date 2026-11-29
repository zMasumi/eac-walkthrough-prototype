// src/routes/orientation.js
// GET /api/orientation?category=office|policy|faq&q=search+text
// Takes your mysql2/promise pool so it reuses the team's existing DB connection.
const express = require('express');

const CATEGORIES = ['office', 'policy', 'faq'];

module.exports = function orientationRoutes(pool) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const { category, q } = req.query;
    const where = ['is_active = 1'];
    const params = [];

    if (CATEGORIES.includes(category)) {
      where.push('category = ?');
      params.push(category);
    }

    if (typeof q === 'string' && q.trim()) {
      const like = `%${q.trim()}%`;
      where.push('(title LIKE ? OR body LIKE ? OR keywords LIKE ? OR location LIKE ?)');
      params.push(like, like, like, like);
    }

    try {
      const [rows] = await pool.query(
        `SELECT id, category, title, body, location, hours, audience, keywords
           FROM orientation_items
          WHERE ${where.join(' AND ')}
          ORDER BY FIELD(category, 'office', 'policy', 'faq'), sort_order, id`,
        params
      );

      // MySQL SET comes back as "new,transferee" -> ["new","transferee"]
      res.json(rows.map((r) => ({ ...r, audience: r.audience ? r.audience.split(',') : [] })));
    } catch (err) {
      console.error('GET /api/orientation failed:', err);
      res.status(500).json({ error: 'Could not load orientation items.' });
    }
  });

  return router;
};
