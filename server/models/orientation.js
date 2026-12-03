// Database queries for the Orientation Guide & FAQs: offices, policies and FAQs
// (see database/orientation_faqs.sql). The search query is Jess Lugo's, from
// her orientation route.
const { pool } = require("../db");

const CATEGORIES = ["office", "policy", "faq"];

// The items, offices first, then policies, then FAQs.
//   category: only that category ("office", "policy" or "faq")
//   q: only items that mention this text
//   includeHidden: also the items staff have hidden (for the Manage Content page)
async function listItems({ category, q, includeHidden = false } = {}) {
  const where = [];
  const params = [];

  if (!includeHidden) where.push("is_active = 1");
  if (CATEGORIES.includes(category)) {
    where.push("category = ?");
    params.push(category);
  }
  if (typeof q === "string" && q.trim()) {
    const like = `%${q.trim()}%`;
    where.push("(title LIKE ? OR body LIKE ? OR keywords LIKE ? OR location LIKE ?)");
    params.push(like, like, like, like);
  }

  const [rows] = await pool.query(
    `SELECT id, category, title, body, location, hours, audience, keywords, sort_order, is_active
       FROM orientation_items
      ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY FIELD(category, 'office', 'policy', 'faq'), sort_order, id`,
    params
  );
  return rows.map(toItem);
}

async function getItem(id) {
  const [rows] = await pool.execute(
    `SELECT id, category, title, body, location, hours, audience, keywords, sort_order, is_active
       FROM orientation_items WHERE id = ?`,
    [id]
  );
  return rows.length > 0 ? toItem(rows[0]) : null;
}

// Adds an item at the end of its category. Returns its id.
async function createItem({ category, title, body, location, hours, audience, keywords, isActive }) {
  const [result] = await pool.execute(
    `INSERT INTO orientation_items (category, title, body, location, hours, audience, keywords, is_active, sort_order)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(MAX(sort_order), 0) + 1 FROM orientation_items WHERE category = ?`,
    [category, title, body, location, hours, audience.join(","), keywords, isActive ? 1 : 0, category]
  );
  return result.insertId;
}

async function updateItem(id, { category, title, body, location, hours, audience, keywords, isActive }) {
  await pool.execute(
    `UPDATE orientation_items
        SET category = ?, title = ?, body = ?, location = ?, hours = ?, audience = ?, keywords = ?, is_active = ?
      WHERE id = ?`,
    [category, title, body, location, hours, audience.join(","), keywords, isActive ? 1 : 0, id]
  );
}

async function deleteItem(id) {
  await pool.execute("DELETE FROM orientation_items WHERE id = ?", [id]);
}

// MySQL gives the audience (a SET column) as "new,transferee". The pages want
// ["new", "transferee"].
function toItem(row) {
  return { ...row, audience: row.audience ? row.audience.split(",") : [], is_active: Boolean(row.is_active) };
}

module.exports = { listItems, getItem, createItem, updateItem, deleteItem };
