// Dashboard: the first page after logging in. What it shows depends on the role:
//   students  their enrollment progress, with a button to continue
//   staff     a summary of the enrollment steps and orientation guide they manage
//   admins    students at a glance, links to their pages, and the staff summary
// Everyone also gets the Orientation & FAQs card and their account details.
// Anyone not logged in is sent to the login page.
(async () => {
  const { h, api, ENROLLEE_TYPES, ROLES } = App;

  const user = await App.requirePage();
  if (!user) return;

  const type = ENROLLEE_TYPES[user.enrolleeType];
  document.getElementById("roleLabel").textContent = type ? `${ROLES[user.role]} · ${type}` : ROLES[user.role];
  document.getElementById("welcome").textContent = `Welcome, ${user.fullName}!`;

  const sections = [];
  if (user.role === "student") sections.push(await studentProgress());
  if (user.role === "admin") sections.push(await adminSummary());
  if (user.role === "staff" || user.role === "admin") sections.push(await contentSummary());
  sections.push(h("div", { class: "grid-2" }, orientationCard(), accountCard()));
  App.setContent(document.getElementById("dashboardContent"), sections);

  // Students: how far they are in their enrollment, and a button to continue.
  async function studentProgress() {
    let walkthrough;
    try {
      walkthrough = await api("/api/walkthrough");
    } catch (err) {
      return errorMessage(err);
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

  // Admins: the main numbers from the Usage Reports page.
  async function adminSummary() {
    let report;
    try {
      report = await api("/api/admin/reports");
    } catch (err) {
      return errorMessage(err);
    }

    const { students, loggedInThisWeek, finished, averageProgress } = report.totals;
    const figure = (label, value) => h("div", {}, h("dt", {}, label), h("dd", {}, value));
    return h("section", { class: "card", "aria-labelledby": "glanceTitle" },
      h("h2", { class: "card-title", id: "glanceTitle" }, "Students at a glance"),
      h("dl", { class: "glance" },
        figure("Student accounts", students.toLocaleString("en-PH")),
        figure("Logged in this week", loggedInThisWeek.toLocaleString("en-PH")),
        figure("Finished every step", finished.toLocaleString("en-PH")),
        figure("Average progress", `${averageProgress}%`)),
      h("p", { class: "card-actions row" },
        h("a", { class: "btn btn-primary", href: "reports.html" }, "See the usage reports"),
        h("a", { class: "btn btn-secondary", href: "users.html" }, "Manage user accounts"))
    );
  }

  // Staff and admins: how many steps each walkthrough has, and how many
  // orientation items students can see.
  async function contentSummary() {
    let walkthroughs;
    let items;
    try {
      [walkthroughs, items] = await Promise.all([
        Promise.all(Object.keys(ENROLLEE_TYPES).map((enrolleeType) => api(`/api/staff/steps?type=${enrolleeType}`))),
        api("/api/staff/orientation").then((data) => data.items)
      ]);
    } catch (err) {
      return errorMessage(err);
    }

    const hidden = items.filter((item) => !item.is_active).length;
    const row = (label, value) => h("div", {}, h("dt", {}, label), h("dd", {}, value));
    return h("section", { class: "card", "aria-labelledby": "contentTitle" },
      h("h2", { class: "card-title", id: "contentTitle" }, "Enrollment content"),
      h("p", { class: "muted" }, "What students see in their walkthrough and on the Orientation page."),
      h("dl", { class: "summary-list" },
        walkthroughs.map((walkthrough) =>
          row(`${ENROLLEE_TYPES[walkthrough.enrolleeType]} walkthrough`, count(walkthrough.steps.length, "step", "steps"))),
        row("Orientation guide", `${count(items.length - hidden, "item", "items")} shown${hidden > 0 ? `, ${hidden} hidden` : ""}`)),
      h("p", { class: "card-actions row" },
        h("a", { class: "btn btn-primary", href: "staff.html" }, "Manage enrollment steps"),
        h("a", { class: "btn btn-secondary", href: "staff.html#orientation" }, "Manage orientation guide"))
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

  function errorMessage(err) {
    return h("p", { class: "alert alert-error", role: "alert" }, err.message);
  }

  function count(number, one, many) {
    return `${number} ${number === 1 ? one : many}`;
  }
})();
