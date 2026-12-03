// Walkthrough page (Fig 7): the student's enrollment steps, each step's
// checklist, and a progress bar. Every change is saved on the server right
// away, and the page is redrawn from the server's answer.
(async () => {
  const { h, api, ENROLLEE_TYPES } = App;
  const STATUS_TEXT = { completed: "Completed", current: "Current step", remaining: "Not started" };
  const STATUS_BADGE = { completed: "badge badge-done", current: "badge badge-current", remaining: "badge" };

  const user = await App.requirePage("student");
  if (!user) return;

  const message = document.getElementById("pageMessage");
  const saveStatus = document.getElementById("saveStatus");
  let walkthrough;     // the server's answer (see server/routes/walkthrough.js)
  let selectedId;      // the step shown on the right
  let busy = false;    // true while a change is being saved

  document.getElementById("typeLabel").textContent =
    `Enrollment walkthrough · ${ENROLLEE_TYPES[user.enrolleeType] || "Student"}`;

  try {
    walkthrough = await api("/api/walkthrough");
  } catch (err) {
    App.showMessage(message, err.message);
    return;
  }
  selectedId = walkthrough.resumeStepId;
  render();

  // ---------- Drawing the page ----------

  function render() {
    const steps = walkthrough.steps;
    const hasSteps = steps.length > 0;
    document.getElementById("progressCard").hidden = !hasSteps;
    document.getElementById("walkthrough").hidden = !hasSteps;
    if (!hasSteps) {
      App.showMessage(message, user.enrolleeType
        ? "No enrollment steps have been set up for your student type yet. Please check again later, or ask the Registrar's Office."
        : "Your account has no student type yet. Please contact the school administrator.", "info");
      return;
    }

    const selected = steps.find((step) => step.id === selectedId) || steps[0];
    selectedId = selected.id;
    renderProgress();
    renderStepList(selected);
    renderStep(selected);
  }

  function renderProgress() {
    const { completed, total, percent } = walkthrough.progress;
    const next = walkthrough.steps.find((step) => step.id === walkthrough.currentStepId);

    App.setContent(document.getElementById("progressCard"),
      h("h2", { class: "card-title", id: "progressTitle" }, "Your progress"),
      h("div", { class: "meter" },
        h("p", { class: "meter-figure" }, `${percent}%`),
        App.progressBar(percent, "progressTitle", `${percent}%, ${completed} of ${total} steps completed`),
        h("p", { class: "meter-caption" },
          `${completed} of ${total} steps completed`,
          next ? ` · Next: Step ${next.number}, ${next.title}` : null
        )
      ),
      next ? null : h("p", { class: "alert alert-success meter-done" }, "You have finished every step of your enrollment.")
    );
  }

  // The list of steps on the left. Each one opens its details on the right.
  function renderStepList(selected) {
    App.setContent(document.getElementById("stepList"), walkthrough.steps.map((step) => {
      const isSelected = step.id === selected.id;
      return h("button", {
        type: "button", role: "tab", id: `step-tab-${step.id}`,
        class: `stepper-tab is-${step.status}`,
        "aria-selected": String(isSelected), "aria-controls": "stepDetail", tabindex: isSelected ? "0" : "-1",
        onclick: () => selectStep(step.id, "tab"),
        onkeydown: (event) => onStepKey(event, step.id)
      },
        h("span", { class: "step-icon", "aria-hidden": "true" }, step.status === "completed" ? "✓" : String(step.number)),
        h("span", {},
          h("span", { class: "step-name" }, `Step ${step.number}: ${step.title}`),
          h("span", { class: "step-state" }, STATUS_TEXT[step.status])
        )
      );
    }));
  }

  // The selected step: instructions, where to go, checklist and buttons.
  function renderStep(step) {
    const steps = walkthrough.steps;
    const previous = steps[step.number - 2];
    const next = steps[step.number];
    const detail = document.getElementById("stepDetail");
    detail.setAttribute("aria-labelledby", `step-tab-${step.id}`);

    App.setContent(detail,
      h("p", { class: "eyebrow" }, `Step ${step.number} of ${steps.length}`),
      h("div", { class: "row-between" },
        h("h2", { class: "card-title step-title", id: "stepTitle", tabindex: "-1" }, step.title),
        h("span", { class: STATUS_BADGE[step.status] }, STATUS_TEXT[step.status])
      ),
      h("p", { class: "step-instructions" }, step.instructions),
      whereToGo(step),
      checklist(step),
      stepActions(step),
      h("div", { class: "step-nav" },
        previous
          ? h("button", { type: "button", class: "btn btn-secondary btn-small", onclick: () => selectStep(previous.id, "panel") }, "← Previous step")
          : h("span"),
        next
          ? h("button", { type: "button", class: "btn btn-secondary btn-small", onclick: () => selectStep(next.id, "panel") }, "Next step →")
          : null
      )
    );
  }

  function whereToGo(step) {
    const rows = [["Office", step.office], ["Location", step.location], ["Hours", step.hours]].filter(([, value]) => value);
    if (rows.length === 0) return null;
    return h("dl", { class: "step-where" },
      rows.map(([label, value]) => h("div", {}, h("dt", {}, label), h("dd", {}, value)))
    );
  }

  function checklist(step) {
    if (step.requirements.length === 0) {
      return h("p", { class: "muted" }, "There is nothing to check off in this step.");
    }
    const locked = step.status === "completed";
    return h("fieldset", { class: "checklist" },
      h("legend", {}, "Checklist"),
      step.requirements.map((requirement) =>
        h("label", { class: requirement.checked ? "check-item is-checked" : "check-item" },
          h("input", {
            type: "checkbox", id: `req-${requirement.id}`, checked: requirement.checked, disabled: locked,
            onchange: (event) => setChecked(requirement.id, event.target.checked)
          }),
          h("span", {}, requirement.label, requirement.details ? h("small", {}, requirement.details) : null)
        )
      )
    );
  }

  function stepActions(step) {
    if (step.status === "completed") {
      const isLastDone = !walkthrough.steps.some((s) => s.number > step.number && s.status === "completed");
      return h("div", { class: "step-actions" },
        h("p", { class: "alert alert-success" }, `✓ Done on ${App.formatDate(step.completedAt)}`),
        isLastDone
          ? h("button", { type: "button", class: "btn btn-secondary btn-small", onclick: () => undoStep(step) }, "Undo")
          : h("p", { class: "hint" }, "To change this step, undo the later steps first.")
      );
    }
    if (step.status === "current") {
      const allChecked = step.requirements.every((requirement) => requirement.checked);
      return h("div", { class: "step-actions" },
        h("button", { type: "button", class: "btn btn-primary", disabled: !allChecked, onclick: () => completeStep(step) }, "Mark step as done"),
        allChecked ? null : h("p", { class: "hint" }, "Check off everything in the checklist first.")
      );
    }
    return h("div", { class: "step-actions" },
      h("p", { class: "hint" }, "Finish the earlier steps first. You can already check off what you have ready.")
    );
  }

  // ---------- What the student does ----------

  // Shows another step and remembers it, so the student continues there next time.
  // focus: "tab" (the step in the list) or "panel" (the step's title).
  function selectStep(id, focus) {
    selectedId = id;
    render();
    document.getElementById(focus === "tab" ? `step-tab-${id}` : "stepTitle").focus();
    api("/api/walkthrough/position", { method: "PUT", body: { stepId: id } }).catch(() => {
      // Not saving the position is not worth bothering the student about.
    });
  }

  // Arrow keys, Home and End move through the list of steps.
  function onStepKey(event, stepId) {
    const steps = walkthrough.steps;
    const index = steps.findIndex((step) => step.id === stepId);
    const target = {
      ArrowDown: steps[(index + 1) % steps.length],
      ArrowRight: steps[(index + 1) % steps.length],
      ArrowUp: steps[(index - 1 + steps.length) % steps.length],
      ArrowLeft: steps[(index - 1 + steps.length) % steps.length],
      Home: steps[0],
      End: steps[steps.length - 1]
    }[event.key];
    if (!target) return;
    event.preventDefault();
    selectStep(target.id, "tab");
  }

  function setChecked(requirementId, checked) {
    return save(
      () => api(`/api/walkthrough/requirements/${requirementId}`, { method: "PUT", body: { checked } }),
      checked ? "Checked off. Saved." : "Unchecked. Saved.",
      `req-${requirementId}`
    );
  }

  async function completeStep(step) {
    const saved = await save(
      () => api(`/api/walkthrough/steps/${step.id}/complete`, { method: "POST" }),
      `Step ${step.number} is done.`,
      "stepTitle"
    );
    // Go on to the next step.
    if (saved && walkthrough.currentStepId) selectStep(walkthrough.currentStepId, "panel");
  }

  function undoStep(step) {
    return save(
      () => api(`/api/walkthrough/steps/${step.id}/complete`, { method: "DELETE" }),
      `Step ${step.number} is no longer marked as done.`,
      "stepTitle"
    );
  }

  // Sends one change to the server, then redraws the page from its answer.
  // If it fails, the page goes back to how it was and shows why.
  async function save(sendChange, doneText, focusId) {
    if (busy) return false;
    busy = true;
    let saved = false;
    try {
      walkthrough = await sendChange();
      message.hidden = true;
      saveStatus.textContent = doneText;
      saved = true;
    } catch (err) {
      App.showMessage(message, err.message);
    }
    busy = false;
    render();
    const focusTarget = document.getElementById(focusId);
    if (focusTarget) focusTarget.focus();
    return saved;
  }
})();
