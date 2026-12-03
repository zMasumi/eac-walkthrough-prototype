// Manage Content page (Fig 9), for staff and admins: the enrollment steps and
// checklists of each student type, and the Orientation Guide & FAQs.
// Every change is saved on the server right away, and the page is redrawn
// from the server's answer. Deleting always asks first.
(async () => {
  const { h, api } = App;
  const CATEGORY_NAMES = { office: "Office", policy: "Policy", faq: "FAQ" };
  const STUDENTS_OF_TYPE = { new: "new students", transferee: "transferees", returnee: "returnees" };
  // The same names as on the Orientation page (orientation.js).
  const AUDIENCE_NAMES = { new: "New students", transferee: "Transferees", returning: "Returning students", parents: "Parents" };

  // The fields of the pop-up forms (see App.formDialog in common.js).
  // The limits match the database columns and server/routes/staff.js.
  const STEP_FIELDS = [
    { name: "title", label: "Title", required: true, max: 120 },
    { name: "instructions", label: "Instructions", type: "textarea", required: true, max: 2000, hint: "What the student does in this step." },
    { name: "office", label: "Office", max: 120, hint: "For example: Registrar's Office" },
    { name: "location", label: "Location", max: 160, hint: "Building and room" },
    { name: "hours", label: "Hours", max: 120, hint: "For example: Mon–Fri, 8:00 AM – 5:00 PM" }
  ];
  const REQUIREMENT_FIELDS = [
    { name: "label", label: "Requirement", required: true, max: 160, hint: "A document to bring or something to do" },
    { name: "details", label: "Details", max: 255, hint: "Optional. For example: Original and 2 photocopies" }
  ];
  const ITEM_FIELDS = [
    { name: "category", label: "Category", type: "select", options: Object.entries(CATEGORY_NAMES) },
    { name: "title", label: "Title", required: true, max: 160, hint: "For an FAQ, the question" },
    { name: "body", label: "Description", type: "textarea", required: true, max: 2000, hint: "For an FAQ, the answer" },
    { name: "location", label: "Location", max: 160, hint: "Offices only" },
    { name: "hours", label: "Hours", max: 120, hint: "Offices only" },
    { name: "audience", label: "Who is it for?", type: "checkboxes", options: Object.entries(AUDIENCE_NAMES) },
    { name: "keywords", label: "Search words", max: 255, hint: "Other words students might search for, separated by spaces" },
    { name: "isActive", label: "Show this item on the Orientation page", type: "switch" }
  ];

  const user = await App.requirePage("staff", "admin");
  if (!user) return;

  const message = document.getElementById("pageMessage");
  const saveStatus = document.getElementById("saveStatus");
  const state = { type: "new", steps: [], category: "all", items: [] };

  setUpTabs();
  setUpFilters();
  document.getElementById("addStep").addEventListener("click", addStep);
  document.getElementById("addItem").addEventListener("click", addItem);
  if (window.location.hash === "#orientation") selectTab("orientation");
  await Promise.all([loadSteps(), loadItems()]);

  // ---------- Enrollment steps ----------

  async function loadSteps() {
    try {
      showSteps(await api(`/api/staff/steps?type=${state.type}`));
    } catch (err) {
      App.showMessage(message, err.message);
    }
  }

  function showSteps(data) {
    if (data.enrolleeType !== state.type) return; // an answer for a type that is no longer selected
    state.steps = data.steps;
    const list = document.getElementById("stepCards");
    if (state.steps.length === 0) {
      App.setContent(list, h("li", { class: "empty-state" },
        `There are no steps for ${STUDENTS_OF_TYPE[state.type]} yet. Use “+ Add step” to add the first one.`));
      return;
    }
    App.setContent(list, state.steps.map(stepCard));
  }

  function stepCard(step, index) {
    const name = `step ${index + 1}, ${step.title}`;
    const where = [step.office, step.location, step.hours].filter(Boolean).join(" · ");
    return h("li", { class: "card content-card" },
      h("div", { class: "content-head" },
        h("div", {},
          h("p", { class: "eyebrow" }, `Step ${index + 1}`),
          h("h2", { class: "content-title" }, step.title)
        ),
        h("div", { class: "content-actions" },
          button(`up-${step.id}`, "Move up", name, () => moveStep(step, "up"), { disabled: index === 0 }),
          button(`down-${step.id}`, "Move down", name, () => moveStep(step, "down"), { disabled: index === state.steps.length - 1 }),
          button(`edit-${step.id}`, "Edit", name, () => editStep(step)),
          button(`delete-${step.id}`, "Delete", name, () => deleteStep(step), { danger: true })
        )
      ),
      where ? h("p", { class: "content-meta" }, where) : null,
      h("p", { class: "content-text" }, step.instructions),
      h("div", { class: "checklist-editor" },
        h("h3", {}, `Checklist (${step.requirements.length})`),
        step.requirements.length === 0
          ? h("p", { class: "muted small" }, "No checklist items yet.")
          : h("ul", {}, step.requirements.map((requirement) => h("li", {},
            h("span", {}, requirement.label, requirement.details ? h("small", {}, requirement.details) : null),
            h("span", { class: "content-actions" },
              button(`edit-req-${requirement.id}`, "Edit", requirement.label, () => editRequirement(step, requirement)),
              button(`delete-req-${requirement.id}`, "Delete", requirement.label, () => deleteRequirement(step, requirement), { danger: true })
            )
          ))),
        button(`add-req-${step.id}`, "+ Add checklist item", name, () => addRequirement(step))
      )
    );
  }

  function addStep() {
    App.formDialog({
      title: `Add a step for ${STUDENTS_OF_TYPE[state.type]}`,
      intro: "The new step goes at the end. Use Move up to put it in its place.",
      fields: STEP_FIELDS,
      saveLabel: "Add step",
      onSave: async (values) => {
        showSteps(await api("/api/staff/steps", { method: "POST", body: { ...values, enrolleeType: state.type } }));
        saveStatus.textContent = "Step added.";
      },
      focusAfter: () => keyed(`edit-${state.steps[state.steps.length - 1].id}`)
    });
  }

  function editStep(step) {
    App.formDialog({
      title: "Edit step",
      fields: STEP_FIELDS,
      values: step,
      onSave: async (values) => {
        showSteps(await api(`/api/staff/steps/${step.id}`, { method: "PUT", body: values }));
        saveStatus.textContent = "Step saved.";
      },
      focusAfter: () => keyed(`edit-${step.id}`)
    });
  }

  async function deleteStep(step) {
    const confirmed = await App.confirmAction({
      title: `Delete “${step.title}”?`,
      message: `This step and its checklist will be removed for ${STUDENTS_OF_TYPE[state.type]}. ` +
        "Students who already finished it lose that part of their progress. This can't be undone.",
      confirmLabel: "Delete step"
    });
    if (!confirmed) return;
    await change(() => api(`/api/staff/steps/${step.id}`, { method: "DELETE" }), showSteps, "Step deleted.", "addStep");
  }

  function moveStep(step, direction) {
    return change(
      () => api(`/api/staff/steps/${step.id}/move`, { method: "POST", body: { direction } }),
      showSteps,
      `Step moved ${direction}.`,
      `${direction}-${step.id}`,
      `edit-${step.id}`
    );
  }

  function addRequirement(step) {
    App.formDialog({
      title: "Add a checklist item",
      intro: `For the step “${step.title}”.`,
      fields: REQUIREMENT_FIELDS,
      saveLabel: "Add item",
      onSave: async (values) => {
        showSteps(await api(`/api/staff/steps/${step.id}/requirements`, { method: "POST", body: values }));
        saveStatus.textContent = "Checklist item added.";
      },
      focusAfter: () => keyed(`add-req-${step.id}`)
    });
  }

  function editRequirement(step, requirement) {
    App.formDialog({
      title: "Edit checklist item",
      intro: `In the step “${step.title}”.`,
      fields: REQUIREMENT_FIELDS,
      values: requirement,
      onSave: async (values) => {
        showSteps(await api(`/api/staff/requirements/${requirement.id}`, { method: "PUT", body: values }));
        saveStatus.textContent = "Checklist item saved.";
      },
      focusAfter: () => keyed(`edit-req-${requirement.id}`)
    });
  }

  async function deleteRequirement(step, requirement) {
    const confirmed = await App.confirmAction({
      title: `Delete “${requirement.label}”?`,
      message: `It will be removed from the checklist of “${step.title}”. This can't be undone.`,
      confirmLabel: "Delete item"
    });
    if (!confirmed) return;
    await change(() => api(`/api/staff/requirements/${requirement.id}`, { method: "DELETE" }), showSteps,
      "Checklist item deleted.", `add-req-${step.id}`);
  }

  // ---------- Orientation Guide & FAQs ----------

  async function loadItems() {
    try {
      showItems(await api("/api/staff/orientation"));
    } catch (err) {
      App.showMessage(message, err.message);
    }
  }

  function showItems(data) {
    state.items = data.items;
    const list = document.getElementById("itemCards");
    const items = state.items.filter((item) => state.category === "all" || item.category === state.category);
    if (items.length === 0) {
      App.setContent(list, h("li", { class: "empty-state" }, "There are no items here yet. Use “+ Add item” to add one."));
      return;
    }
    App.setContent(list, items.map(itemCard));
  }

  function itemCard(item) {
    const where = [item.location, item.hours].filter(Boolean).join(" · ");
    const audience = item.audience.map((who) => AUDIENCE_NAMES[who] || who).join(", ");
    return h("li", { class: item.is_active ? "card content-card" : "card content-card is-hidden" },
      h("div", { class: "content-head" },
        h("div", {},
          h("p", { class: "eyebrow" }, CATEGORY_NAMES[item.category]),
          h("h2", { class: "content-title" }, item.title, item.is_active ? null : h("span", { class: "badge badge-off" }, "Hidden"))
        ),
        h("div", { class: "content-actions" },
          button(`toggle-${item.id}`, item.is_active ? "Hide" : "Show", item.title, () => toggleItem(item)),
          button(`edit-item-${item.id}`, "Edit", item.title, () => editItem(item)),
          button(`delete-item-${item.id}`, "Delete", item.title, () => deleteItem(item), { danger: true })
        )
      ),
      where ? h("p", { class: "content-meta" }, where) : null,
      h("p", { class: "content-text" }, item.body),
      audience ? h("p", { class: "content-meta" }, `For: ${audience}`) : null
    );
  }

  // What the server needs to save an item (server/routes/staff.js).
  function itemBody(item, changes = {}) {
    const { category, title, body, location, hours, audience, keywords } = item;
    return { category, title, body, location, hours, audience, keywords, isActive: item.is_active, ...changes };
  }

  function addItem() {
    const category = state.category === "all" ? "office" : state.category;
    App.formDialog({
      title: "Add an orientation item",
      fields: ITEM_FIELDS,
      values: { category, audience: Object.keys(AUDIENCE_NAMES), isActive: true },
      saveLabel: "Add item",
      onSave: async (values) => {
        showItems(await api("/api/staff/orientation", { method: "POST", body: values }));
        saveStatus.textContent = "Item added.";
      },
      focusAfter: () => keyed("addItem")
    });
  }

  function editItem(item) {
    App.formDialog({
      title: "Edit orientation item",
      fields: ITEM_FIELDS,
      values: { ...item, isActive: item.is_active },
      onSave: async (values) => {
        showItems(await api(`/api/staff/orientation/${item.id}`, { method: "PUT", body: values }));
        saveStatus.textContent = "Item saved.";
      },
      focusAfter: () => keyed(`edit-item-${item.id}`)
    });
  }

  function toggleItem(item) {
    return change(
      () => api(`/api/staff/orientation/${item.id}`, { method: "PUT", body: itemBody(item, { isActive: !item.is_active }) }),
      showItems,
      item.is_active ? "Item hidden from the Orientation page." : "Item shown on the Orientation page.",
      `toggle-${item.id}`
    );
  }

  async function deleteItem(item) {
    const confirmed = await App.confirmAction({
      title: `Delete “${item.title}”?`,
      message: "It will be removed from the Orientation page. To take it off the page only for now, use Hide instead. This can't be undone.",
      confirmLabel: "Delete item"
    });
    if (!confirmed) return;
    await change(() => api(`/api/staff/orientation/${item.id}`, { method: "DELETE" }), showItems, "Item deleted.", "addItem");
  }

  // ---------- Shared parts ----------

  // A small button. context names what it is for, for screen readers:
  // "Edit, step 2, Advising".
  function button(key, text, context, onclick, { disabled = false, danger = false } = {}) {
    return h("button", {
      type: "button", class: danger ? "btn btn-small btn-danger" : "btn btn-small btn-secondary",
      "data-key": key, "aria-label": `${text}, ${context}`, disabled, onclick
    }, text);
  }

  function keyed(key) {
    return document.querySelector(`[data-key="${key}"]`) || document.getElementById(key);
  }

  // Sends a change that has no pop-up form, redraws the list, and puts the
  // keyboard focus back on a button (or on fallbackKey if that one is disabled now).
  async function change(send, show, doneText, focusKey, fallbackKey) {
    try {
      show(await send());
      message.hidden = true;
      saveStatus.textContent = doneText;
    } catch (err) {
      App.showMessage(message, err.message);
    }
    const target = keyed(focusKey);
    const fallback = fallbackKey && keyed(fallbackKey);
    if (target && !target.disabled) target.focus();
    else if (fallback) fallback.focus();
  }

  function setUpTabs() {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(tab.id.replace("tab-", "")));
      tab.addEventListener("keydown", (event) => {
        const next = {
          ArrowRight: tabs[(index + 1) % tabs.length],
          ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length]
        }[event.key];
        if (!next) return;
        event.preventDefault();
        selectTab(next.id.replace("tab-", ""));
        next.focus();
      });
    });
  }

  function selectTab(name) {
    for (const tab of document.querySelectorAll('[role="tab"]')) {
      const selected = tab.id === `tab-${name}`;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
    }
    history.replaceState(null, "", `#${name}`);
  }

  function setUpFilters() {
    for (const typeButton of document.querySelectorAll("#typeButtons button")) {
      typeButton.addEventListener("click", () => {
        state.type = typeButton.dataset.type;
        press("#typeButtons", typeButton);
        loadSteps();
      });
    }
    for (const categoryButton of document.querySelectorAll("#categoryButtons button")) {
      categoryButton.addEventListener("click", () => {
        state.category = categoryButton.dataset.category;
        press("#categoryButtons", categoryButton);
        showItems({ items: state.items });
      });
    }
  }

  function press(group, pressed) {
    for (const groupButton of document.querySelectorAll(`${group} button`)) {
      groupButton.setAttribute("aria-pressed", String(groupButton === pressed));
    }
  }
})();
