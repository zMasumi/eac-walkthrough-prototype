// Staff content management API (Fig 9). Staff and admins only.
// Requirements: docs/requirements/staff_content_management_tasks_requirements_orientation.md
//
// Enrollment steps, for one student type at a time:
//   GET    /api/staff/steps?type=new          the steps of a student type, with their checklists
//   POST   /api/staff/steps                   { enrolleeType, title, instructions, office, location, hours }  adds a step at the end
//   PUT    /api/staff/steps/:id               { title, instructions, office, location, hours }
//   DELETE /api/staff/steps/:id               also deletes its checklist and the students' progress on it
//   POST   /api/staff/steps/:id/move          { direction: "up" or "down" }
// Checklists:
//   POST   /api/staff/steps/:id/requirements  { label, details }  adds an item at the end of the checklist
//   PUT    /api/staff/requirements/:id        { label, details }
//   DELETE /api/staff/requirements/:id
// All of these answer with { enrolleeType, steps } for that student type.
//
// Orientation Guide & FAQs:
//   GET    /api/staff/orientation             every item, hidden ones too
//   POST   /api/staff/orientation             { category, title, body, location, hours, audience, keywords, isActive }
//   PUT    /api/staff/orientation/:id         (the same fields)
//   DELETE /api/staff/orientation/:id
// All of these answer with { items }.
//
// Students see every change the next time they open or refresh their page.
// Each change is also saved in the activity log for the admin's usage reports.
const express = require("express");
const { requireRole } = require("../middleware/requireLogin");
const { ENROLLEE_TYPES, InputError, text, oneOf, yesNo, parseId } = require("../validate");

const TYPE_NAMES = { new: "New Student", transferee: "Transferee", returnee: "Returnee" };
const CATEGORIES = ["office", "policy", "faq"];
// Must match the audience SET column in database/orientation_faqs.sql.
const AUDIENCES = ["new", "transferee", "returning", "parents"];

function createStaffRouter({ steps, orientation, activity }) {
  const router = express.Router();
  router.use(requireRole("staff", "admin"));

  const logChange = (req, details) => activity.log(req.session.user.id, "content_changed", details);
  const stepsOf = async (enrolleeType) => ({ enrolleeType, steps: await steps.getSteps(enrolleeType) });
  const allItems = async () => ({ items: await orientation.listItems({ includeHidden: true }) });

  // ---------- Enrollment steps ----------

  router.get("/steps", async (req, res) => {
    const enrolleeType = oneOf(req.query.type, ENROLLEE_TYPES, "Choose a student type.");
    res.json(await stepsOf(enrolleeType));
  });

  router.post("/steps", async (req, res) => {
    const body = req.body || {};
    const enrolleeType = oneOf(body.enrolleeType, ENROLLEE_TYPES, "Choose a student type.");
    const fields = stepFields(body);

    await steps.createStep({ enrolleeType, ...fields });
    await logChange(req, `Added step "${fields.title}" (${TYPE_NAMES[enrolleeType]})`);
    res.status(201).json(await stepsOf(enrolleeType));
  });

  router.put("/steps/:id", async (req, res) => {
    const step = await findStep(req.params.id);
    const fields = stepFields(req.body || {});

    await steps.updateStep(step.id, fields);
    await logChange(req, `Edited step "${fields.title}" (${TYPE_NAMES[step.enrollee_type]})`);
    res.json(await stepsOf(step.enrollee_type));
  });

  router.delete("/steps/:id", async (req, res) => {
    const step = await findStep(req.params.id);

    await steps.deleteStep(step.id);
    await logChange(req, `Deleted step "${step.title}" (${TYPE_NAMES[step.enrollee_type]})`);
    res.json(await stepsOf(step.enrollee_type));
  });

  router.post("/steps/:id/move", async (req, res) => {
    const step = await findStep(req.params.id);
    const direction = oneOf((req.body || {}).direction, ["up", "down"], "Choose to move the step up or down.");

    await steps.moveStep(step.id, direction);
    await logChange(req, `Moved step "${step.title}" ${direction} (${TYPE_NAMES[step.enrollee_type]})`);
    res.json(await stepsOf(step.enrollee_type));
  });

  // ---------- Checklists ----------

  router.post("/steps/:id/requirements", async (req, res) => {
    const step = await findStep(req.params.id);
    const fields = requirementFields(req.body || {});

    await steps.createRequirement(step.id, fields);
    await logChange(req, `Added "${fields.label}" to step "${step.title}" (${TYPE_NAMES[step.enrollee_type]})`);
    res.status(201).json(await stepsOf(step.enrollee_type));
  });

  router.put("/requirements/:id", async (req, res) => {
    const { requirement, step } = await findRequirement(req.params.id);
    const fields = requirementFields(req.body || {});

    await steps.updateRequirement(requirement.id, fields);
    await logChange(req, `Edited "${fields.label}" in step "${step.title}" (${TYPE_NAMES[step.enrollee_type]})`);
    res.json(await stepsOf(step.enrollee_type));
  });

  router.delete("/requirements/:id", async (req, res) => {
    const { requirement, step } = await findRequirement(req.params.id);

    await steps.deleteRequirement(requirement.id);
    await logChange(req, `Deleted "${requirement.label}" from step "${step.title}" (${TYPE_NAMES[step.enrollee_type]})`);
    res.json(await stepsOf(step.enrollee_type));
  });

  // ---------- Orientation Guide & FAQs ----------

  router.get("/orientation", async (req, res) => {
    res.json(await allItems());
  });

  router.post("/orientation", async (req, res) => {
    const fields = itemFields(req.body || {});

    await orientation.createItem(fields);
    await logChange(req, `Added orientation item "${fields.title}"`);
    res.status(201).json(await allItems());
  });

  router.put("/orientation/:id", async (req, res) => {
    const item = await findItem(req.params.id);
    const fields = itemFields(req.body || {});

    await orientation.updateItem(item.id, fields);
    let change = "Edited";
    if (item.is_active !== fields.isActive) change = fields.isActive ? "Showed" : "Hid";
    await logChange(req, `${change} orientation item "${fields.title}"`);
    res.json(await allItems());
  });

  router.delete("/orientation/:id", async (req, res) => {
    const item = await findItem(req.params.id);

    await orientation.deleteItem(item.id);
    await logChange(req, `Deleted orientation item "${item.title}"`);
    res.json(await allItems());
  });

  // ---------- Finding the record named in the URL (404 if there is none) ----------

  async function findStep(rawId) {
    const step = await steps.getStep(parseId(rawId, "Step"));
    if (!step) throw new InputError("Step not found.", 404);
    return step;
  }

  async function findRequirement(rawId) {
    const requirement = await steps.getRequirement(parseId(rawId, "Requirement"));
    const step = requirement && (await steps.getStep(requirement.step_id));
    if (!step) throw new InputError("Requirement not found.", 404);
    return { requirement, step };
  }

  async function findItem(rawId) {
    const item = await orientation.getItem(parseId(rawId, "Item"));
    if (!item) throw new InputError("Item not found.", 404);
    return item;
  }

  return router;
}

// ---------- Checking what the forms send ----------

function stepFields(body) {
  return {
    title: text(body, "title", { label: "Title", required: true, max: 120 }),
    instructions: text(body, "instructions", { label: "Instructions", required: true, max: 2000 }),
    office: text(body, "office", { label: "Office", max: 120 }),
    location: text(body, "location", { label: "Location", max: 160 }),
    hours: text(body, "hours", { label: "Hours", max: 120 })
  };
}

function requirementFields(body) {
  return {
    label: text(body, "label", { label: "Requirement", required: true, max: 160 }),
    details: text(body, "details", { label: "Details", max: 255 })
  };
}

function itemFields(body) {
  const audience = body.audience === undefined ? [] : body.audience;
  if (!Array.isArray(audience) || !audience.every((who) => AUDIENCES.includes(who))) {
    throw new InputError("Choose who the item is for.");
  }
  return {
    category: oneOf(body.category, CATEGORIES, "Choose a category."),
    title: text(body, "title", { label: "Title", required: true, max: 160 }),
    body: text(body, "body", { label: "Description", required: true, max: 2000 }),
    location: text(body, "location", { label: "Location", max: 160 }),
    hours: text(body, "hours", { label: "Hours", max: 120 }),
    audience: AUDIENCES.filter((who) => audience.includes(who)),
    keywords: text(body, "keywords", { label: "Search words", max: 255 }),
    isActive: body.isActive === undefined ? true : yesNo(body.isActive, "Say whether the item is shown.")
  };
}

module.exports = { createStaffRouter };
