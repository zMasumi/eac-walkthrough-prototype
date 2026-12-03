// Dashboard: the first page after logging in. Shows who is logged in and
// links to what their role can use. Anyone not logged in is sent to the login page.
(async () => {
  const { h, ENROLLEE_TYPES, ROLES } = App;

  const user = await App.requirePage();
  if (!user) return;

  const type = ENROLLEE_TYPES[user.enrolleeType];
  document.getElementById("roleLabel").textContent = type ? `${ROLES[user.role]} · ${type}` : ROLES[user.role];
  document.getElementById("welcome").textContent = `Welcome, ${user.fullName}!`;

  document.getElementById("dashboardContent").replaceChildren(
    h("div", { class: "grid-2" },
      h("section", { class: "card" },
        h("h2", { class: "card-title" }, "Orientation & FAQs"),
        h("p", {}, "Offices, campus policies and answers to common enrollment questions."),
        h("a", { class: "btn btn-secondary", href: "orientation.html" }, "Open the orientation guide")
      ),
      h("section", { class: "card" },
        h("h2", { class: "card-title" }, "Your account"),
        h("p", { class: "muted" }, user.email),
        type ? h("p", {}, `Enrollee type: ${type}`) : null
      )
    )
  );
})();
