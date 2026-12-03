// User Accounts page, for admins: every account, with a role filter and a
// search. Admins add accounts, change roles and student types, and disable or
// enable accounts. Their own account can't be changed (see server/routes/admin.js).
(async () => {
  const { h, api, ENROLLEE_TYPES, ROLES } = App;

  // The fields of the pop-up forms (see App.formDialog in common.js).
  // The limits match the database columns and server/routes/admin.js.
  const ROLE_OPTIONS = Object.entries(ROLES);
  const TYPE_OPTIONS = Object.entries(ENROLLEE_TYPES);
  const ADD_FIELDS = [
    { name: "fullName", label: "Full name", required: true, max: 100 },
    { name: "email", label: "Email", type: "email", required: true, max: 100 },
    { name: "password", label: "Password", type: "password", required: true, max: 72, autocomplete: "new-password",
      hint: "At least 8 characters. Give it to the person privately." },
    { name: "role", label: "Role", type: "select", options: ROLE_OPTIONS },
    { name: "enrolleeType", label: "Student type", type: "select", options: TYPE_OPTIONS }
  ];
  const EDIT_FIELDS = [
    { name: "role", label: "Role", type: "select", options: ROLE_OPTIONS },
    { name: "enrolleeType", label: "Student type", type: "select", options: TYPE_OPTIONS },
    { name: "isActive", label: "This account can log in", type: "switch",
      hint: "When this is off, the person is logged out and can't log in until it is turned on again." }
  ];

  const user = await App.requirePage("admin");
  if (!user) return;

  const message = document.getElementById("pageMessage");
  const saveStatus = document.getElementById("saveStatus");
  const search = document.getElementById("search");
  const state = { role: "all", accounts: [] };

  for (const roleButton of document.querySelectorAll("#roleButtons button")) {
    roleButton.addEventListener("click", () => {
      state.role = roleButton.dataset.role;
      for (const other of document.querySelectorAll("#roleButtons button")) {
        other.setAttribute("aria-pressed", String(other === roleButton));
      }
      showAccounts();
    });
  }
  search.addEventListener("input", showAccounts);
  document.getElementById("addAccount").addEventListener("click", addAccount);

  try {
    state.accounts = (await api("/api/admin/users")).users;
    showAccounts();
  } catch (err) {
    App.showMessage(message, err.message);
  }

  function showAccounts() {
    const words = search.value.trim().toLowerCase();
    const shown = state.accounts
      .filter((account) => state.role === "all" || account.role === state.role)
      .filter((account) => !words || `${account.full_name} ${account.email}`.toLowerCase().includes(words));

    document.getElementById("countText").textContent = `Showing ${shown.length} of ${state.accounts.length} accounts`;
    const rows = document.getElementById("accountRows");
    if (shown.length === 0) {
      App.setContent(rows, h("tr", {}, h("td", { colspan: "5", class: "empty-cell" }, "No accounts match.")));
      return;
    }
    App.setContent(rows, shown.map(accountRow));
  }

  function accountRow(account) {
    const isMe = account.id === user.id;
    const type = account.role === "student" ? ENROLLEE_TYPES[account.enrollee_type] : null;
    return h("tr", { class: account.is_active ? null : "is-disabled" },
      h("td", {},
        h("span", { class: "cell-main" }, account.full_name, isMe ? " (you)" : null),
        h("span", { class: "cell-sub" }, account.email)),
      h("td", {},
        h("span", { class: "cell-main" }, ROLES[account.role]),
        type ? h("span", { class: "cell-sub" }, type) : null),
      h("td", {}, account.is_active
        ? h("span", { class: "badge badge-done" }, "Active")
        : h("span", { class: "badge badge-off" }, "Disabled")),
      h("td", { class: "nowrap" }, App.formatDateTime(account.last_login_at, "Never")),
      h("td", { class: "cell-actions" }, isMe
        ? h("span", { class: "muted small" }, "Ask another admin to change it")
        : h("span", { class: "content-actions" },
          button(`edit-${account.id}`, "Edit", account.full_name, () => editAccount(account)),
          account.is_active
            ? button(`toggle-${account.id}`, "Disable", account.full_name, () => setActive(account, false), true)
            : button(`toggle-${account.id}`, "Enable", account.full_name, () => setActive(account, true))))
    );
  }

  function addAccount() {
    App.formDialog({
      title: "Add an account",
      intro: "Students usually make their own account on the Register page. Staff and admin accounts are added here.",
      fields: ADD_FIELDS,
      values: { role: "staff" },
      saveLabel: "Add account",
      onSave: async (values) => {
        state.accounts = (await api("/api/admin/users", { method: "POST", body: values })).users;
        showAccounts();
        message.hidden = true;
        saveStatus.textContent = `Account added for ${values.fullName.trim()}.`;
      },
      focusAfter: () => document.getElementById("addAccount")
    });
    showTypeOnlyForStudents();
  }

  function editAccount(account) {
    App.formDialog({
      title: `Edit ${account.full_name}`,
      intro: account.email,
      fields: EDIT_FIELDS,
      values: { role: account.role, enrolleeType: account.enrollee_type || "new", isActive: account.is_active },
      onSave: (values) => save(account, values, "Account saved."),
      focusAfter: () => keyed(`edit-${account.id}`)
    });
    showTypeOnlyForStudents();
  }

  // In the open pop-up form, shows "Student type" only while the role is Student.
  function showTypeOnlyForStudents() {
    const form = document.querySelector("dialog[open] form");
    const role = form.querySelector('select[name="role"]');
    const typeField = form.querySelector('select[name="enrolleeType"]').closest(".field");
    const update = () => { typeField.hidden = role.value !== "student"; };
    role.addEventListener("change", update);
    update();
  }

  async function setActive(account, isActive) {
    if (!isActive) {
      const confirmed = await App.confirmAction({
        title: `Disable ${account.full_name}'s account?`,
        message: "They are logged out and can't log in until the account is enabled again. Their progress and activity are kept.",
        confirmLabel: "Disable account"
      });
      if (!confirmed) return;
    }
    try {
      await save(account, { role: account.role, enrolleeType: account.enrollee_type, isActive },
        isActive ? "Account enabled." : "Account disabled.");
    } catch (err) {
      App.showMessage(message, err.message);
    }
    const target = keyed(`toggle-${account.id}`);
    if (target) target.focus();
  }

  async function save(account, values, doneText) {
    state.accounts = (await api(`/api/admin/users/${account.id}`, { method: "PUT", body: values })).users;
    showAccounts();
    message.hidden = true;
    saveStatus.textContent = doneText;
  }

  // A small button. context names whose account it is for, for screen
  // readers: "Edit, Ana Reyes".
  function button(key, text, context, onclick, danger = false) {
    return h("button", {
      type: "button", class: danger ? "btn btn-small btn-danger" : "btn btn-small btn-secondary",
      "data-key": key, "aria-label": `${text}, ${context}`, onclick
    }, text);
  }

  function keyed(key) {
    return document.querySelector(`[data-key="${key}"]`);
  }
})();
