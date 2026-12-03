// Student walkthrough and progress tracker API (Fig 7). Students only.
//   GET    /api/walkthrough                     the student's steps, checklists and progress
//   PUT    /api/walkthrough/requirements/:id    { checked: true or false }  checks off a requirement
//   POST   /api/walkthrough/steps/:id/complete  marks a step as done
//   DELETE /api/walkthrough/steps/:id/complete  undoes that
//   PUT    /api/walkthrough/position            { stepId }  the step the student is looking at,
//                                               so they continue there next time
// Each one answers with the whole walkthrough, so the page can redraw itself.
//
// Rules: steps are done in order, and a step is done only when everything on
// its checklist is checked. A finished step's checklist is locked until the
// student undoes the step, and only the last finished step can be undone.
const express = require("express");
const { requireRole } = require("../middleware/requireLogin");
const { InputError, yesNo, parseId } = require("../validate");

function createWalkthroughRouter({ steps, progress, activity }) {
  const router = express.Router();
  router.use(requireRole("student"));

  // The student's walkthrough, as the page shows it.
  async function load(user) {
    const [stepList, done] = await Promise.all([
      user.enrolleeType ? steps.getSteps(user.enrolleeType) : [],
      progress.getProgress(user.id)
    ]);
    return buildWalkthrough(user.enrolleeType, stepList, done);
  }

  router.get("/", async (req, res) => {
    res.json(await load(req.session.user));
  });

  router.put("/requirements/:id", async (req, res) => {
    const user = req.session.user;
    const id = parseId(req.params.id, "Requirement");
    const checked = yesNo((req.body || {}).checked, "Say whether the requirement is checked.");

    const step = (await load(user)).steps.find((s) => s.requirements.some((r) => r.id === id));
    if (!step) throw new InputError("Requirement not found.", 404);
    if (step.status === "completed") {
      throw new InputError("This step is already done. Undo it first to change its checklist.", 409);
    }

    await progress.setRequirementChecked(user.id, id, checked);
    res.json(await load(user));
  });

  router.post("/steps/:id/complete", async (req, res) => {
    const user = req.session.user;
    const step = findStep(await load(user), req.params.id);

    if (step.status !== "completed") {
      if (step.status !== "current") throw new InputError("Finish the earlier steps first.", 409);
      if (step.requirements.some((r) => !r.checked)) {
        throw new InputError("Check off everything in this step's checklist first.", 409);
      }
      await progress.setStepCompleted(user.id, step.id, true);
      await activity.log(user.id, "step_completed", `Step ${step.number}: ${step.title}`);
    }
    res.json(await load(user));
  });

  router.delete("/steps/:id/complete", async (req, res) => {
    const user = req.session.user;
    const walkthrough = await load(user);
    const step = findStep(walkthrough, req.params.id);

    if (step.status === "completed") {
      if (walkthrough.steps.some((s) => s.number > step.number && s.status === "completed")) {
        throw new InputError("Undo the later steps first.", 409);
      }
      await progress.setStepCompleted(user.id, step.id, false);
    }
    res.json(await load(user));
  });

  router.put("/position", async (req, res) => {
    const user = req.session.user;
    const step = findStep(await load(user), String((req.body || {}).stepId));

    await progress.saveLastStep(user.id, step.id);
    res.json(await load(user));
  });

  return router;
}

// One of the student's own steps, or a 404 error.
function findStep(walkthrough, rawId) {
  const id = parseId(rawId, "Step");
  const step = walkthrough.steps.find((s) => s.id === id);
  if (!step) throw new InputError("Step not found.", 404);
  return step;
}

// Puts the steps and the student's progress together. Each step is
// "completed", "current" (the first one not done yet) or "remaining".
// Progress (%) = completed steps / all steps x 100.
function buildWalkthrough(enrolleeType, stepList, done) {
  const completedAt = new Map(done.completed.map((row) => [row.stepId, row.completedAt]));
  const checked = new Set(done.checked);
  const current = stepList.find((step) => !completedAt.has(step.id));

  const steps = stepList.map((step, index) => ({
    id: step.id,
    number: index + 1,
    title: step.title,
    instructions: step.instructions,
    office: step.office,
    location: step.location,
    hours: step.hours,
    status: completedAt.has(step.id) ? "completed" : step === current ? "current" : "remaining",
    completedAt: completedAt.get(step.id) || null,
    requirements: step.requirements.map((r) => ({ id: r.id, label: r.label, details: r.details, checked: checked.has(r.id) }))
  }));

  const completedCount = steps.filter((step) => step.status === "completed").length;
  // Open the page where the student left off: the step they looked at last,
  // or else the current step, or else (all done) the last step.
  const resume = steps.find((step) => step.id === done.lastStepId)
    || steps.find((step) => step.status === "current")
    || steps[steps.length - 1];

  return {
    enrolleeType,
    steps,
    progress: {
      completed: completedCount,
      total: steps.length,
      percent: steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0
    },
    currentStepId: current ? current.id : null,
    resumeStepId: resume ? resume.id : null
  };
}

module.exports = { createWalkthroughRouter, buildWalkthrough };
