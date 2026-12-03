// Dashboard: the first page after logging in. Shows who is logged in and
// links to what their role can use. Anyone not logged in is sent to the login page.
(async () => {
  const { h, api, ENROLLEE_TYPES, ROLES } = App;

  const user = await App.requirePage();
  if (!user) return;

  const type = ENROLLEE_TYPES[user.enrolleeType];
  document.getElementById("roleLabel").textContent = type ? `${ROLES[user.role]} · ${type}` : ROLES[user.role];
  document.getElementById("welcome").textContent = `Welcome, ${user.fullName}!`;

  const sections = [];
  if (user.role === "student") sections.push(await studentProgress());
  sections.push(h("div", { class: "grid-2" }, orientationCard(), accountCard()));
  App.setContent(document.getElementById("dashboardContent"), sections);

  // Students: how far they are in their enrollment, and a button to continue.
  async function studentProgress() {
    let walkthrough;
    try {
      walkthrough = await api("/api/walkthrough");
    } catch (err) {
      return h("p", { class: "alert alert-error", role: "alert" }, err.message);
    }

    const { completed, total, percent } = walkthrough.progress;
    const title = h("h2", { class: "card-title", id: "progressTitle" }, "Your enrollment progress");
    if (total === 0) {
      return h("section", { class: "card" }, title,
        h("p", { class: "muted" }, "No enrollment steps have been set up for your student type yet. Please check again later."));
    }

    const next = walkthrough.steps.find((step) => step.id === walkthrough.currentStepId);
    let buttonText = "Continue my walkthrough";
    if (completed === 0) buttonText = "Start my walkthrough";
    if (!next) buttonText = "Review my steps";

    return h("section", { class: "card", "aria-labelledby": "progressTitle" },
      title,
      h("div", { class: "meter" },
        h("p", { class: "meter-figure" }, `${percent}%`),
        App.progressBar(percent, "progressTitle", `${percent}%, ${completed} of ${total} steps completed`),
        h("p", { class: "meter-caption" },
          `${completed} of ${total} steps completed`,
          next ? ` · Next: Step ${next.number}, ${next.title}` : " · You have finished every step"
        )
      ),
      h("p", { class: "card-actions" }, h("a", { class: "btn btn-primary", href: "walkthrough.html" }, buttonText))
    );
  }

  function orientationCard() {
    return h("section", { class: "card" },
      h("h2", { class: "card-title" }, "Orientation & FAQs"),
      h("p", {}, "Offices, campus policies and answers to common enrollment questions."),
      h("a", { class: "btn btn-secondary", href: "orientation.html" }, "Open the orientation guide")
    );
  }

  function accountCard() {
    return h("section", { class: "card" },
      h("h2", { class: "card-title" }, "Your account"),
      h("p", { class: "muted" }, user.email),
      type ? h("p", {}, `Enrollee type: ${type}`) : null
    );
  }
})();
