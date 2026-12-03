// Shared by every page. Load it before the page's own script.
//   App.api(path, { method, body })  talks to the server; a problem becomes an Error with the server's message
//   App.requirePage("admin", ...)    for pages that need a login: checks who is logged in and draws the top bar
//   App.h("p", { class: "x" }, "text") builds an element. Text is always shown as text, never run as HTML,
//                                      so whatever staff or students type can't break or attack the page.
//   App.confirmAction({...})          asks "Are you sure?" in a pop-up before something is deleted
// The top bar also has the "Dark mode" button (the colours are chosen by js/theme.js).
const App = (() => {
  "use strict";

  const ENROLLEE_TYPES = { new: "New Student", transferee: "Transferee", returnee: "Returnee" };
  const ROLES = { student: "Student", staff: "Staff", admin: "Admin" };

  // The top bar's links for each role.
  const NAV = {
    student: [["dashboard.html", "Dashboard"], ["walkthrough.html", "My Walkthrough"], ["orientation.html", "Orientation & FAQs"]],
    staff: [["dashboard.html", "Dashboard"], ["staff.html", "Manage Content"], ["orientation.html", "Orientation & FAQs"]],
    admin: [
      ["dashboard.html", "Dashboard"], ["users.html", "User Accounts"], ["reports.html", "Usage Reports"],
      ["staff.html", "Manage Content"], ["orientation.html", "Orientation & FAQs"]
    ],
    visitor: [["orientation.html", "Orientation & FAQs"], ["login.html", "Log In"], ["register.html", "Register"]]
  };

  async function api(path, { method = "GET", body } = {}) {
    let response;
    try {
      response = await fetch(path, {
        method,
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch (err) {
      throw new Error("Cannot reach the server. Please try again later.");
    }

    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      // The login has expired (or the server restarted): log in again.
      window.location.href = "login.html";
    }
    if (!response.ok) {
      const error = new Error(data.error || "Something went wrong. Please try again.");
      error.status = response.status;
      throw error;
    }
    return data;
  }

  // The logged-in user, or null for a visitor.
  async function getCurrentUser() {
    const response = await fetch("/api/auth/session");
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error("Something went wrong. Please try again later.");
    return data.user;
  }

  // For pages that need a login. Returns the user, or null while the browser
  // moves away: visitors go to the login page, and users whose role can't use
  // this page go to their dashboard. Example: const user = await App.requirePage("admin");
  async function requirePage(...roles) {
    let user;
    try {
      user = await getCurrentUser();
    } catch (err) {
      showPageError("Cannot reach the server. Please try again later.");
      return null;
    }
    if (!user) {
      window.location.replace("login.html");
      return null;
    }
    if (roles.length > 0 && !roles.includes(user.role)) {
      window.location.replace("dashboard.html");
      return null;
    }
    renderTopbar(user);
    return user;
  }

  function renderTopbar(user) {
    const bar = document.getElementById("topbar");
    if (!bar) return;

    const pageName = (href) => href.split("/").pop().replace(/\.html$/, "") || "index";
    const here = pageName(window.location.pathname);
    const links = NAV[user ? user.role : "visitor"] || [];

    const nav = h("nav", { class: "topnav", "aria-label": "Main" },
      h("ul", {}, links.map(([href, label]) =>
        h("li", {}, h("a", { href, "aria-current": pageName(href) === here ? "page" : null }, label))
      ))
    );
    const account = h("div", { class: "account" },
      user && h("span", {}, user.fullName, " ", h("span", { class: "badge" }, ROLES[user.role] || user.role)),
      // The buttons stay together, so on a narrow phone they move under the name as a pair.
      h("div", { class: "account-actions" },
        themeButton(),
        user && h("button", { type: "button", class: "btn btn-small btn-on-dark", onclick: logOut }, "Log Out")
      )
    );

    setContent(bar, h("div", { class: "wrap topbar-inner" },
      h("a", { class: "brand", href: "/" }, h("strong", {}, "EAC Cavite"), h("span", {}, "Enrollment Walkthrough & Orientation")),
      nav,
      account
    ));
  }

  // A toggle button: "pressed" means dark mode is on. The choice is
  // remembered in this browser (js/theme.js).
  function themeButton() {
    if (!window.Theme) return null; // the page doesn't load js/theme.js
    return h("button", {
      type: "button", class: "btn btn-small btn-on-dark theme-toggle", "aria-pressed": String(isDark()),
      onclick: () => window.Theme.set(isDark() ? "light" : "dark")
    }, moonIcon(), "Dark mode");
  }

  function isDark() {
    return Boolean(window.Theme) && window.Theme.current() === "dark";
  }

  // The theme can also change by itself (the computer's setting, or another tab).
  window.addEventListener("themechange", () => {
    for (const button of document.querySelectorAll(".theme-toggle")) {
      button.setAttribute("aria-pressed", String(isDark()));
    }
  });

  function moonIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z");
    svg.append(path);
    return svg;
  }

  async function logOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      // Go to the login page anyway.
    }
    window.location.href = "login.html";
  }

  // Builds an element: h("a", { href: "x.html", class: "btn" }, "Open").
  // Attributes named on... (onclick, onchange) become event listeners.
  function h(tag, attributes, ...children) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (name.startsWith("on")) element.addEventListener(name.slice(2), value);
      else if (name === "class") element.className = value;
      else element.setAttribute(name, value === true ? "" : value);
    }
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      element.append(child instanceof Node ? child : String(child));
    }
    return element;
  }

  // Replaces what is inside an element. Like h(), it skips null and false,
  // so optional parts can be left out: App.setContent(card, title, hasNote && note).
  function setContent(element, ...children) {
    const holder = h("div", {}, children);
    element.replaceChildren(...holder.childNodes);
  }

  // Shows a message in an element that has class "alert": kind is "error", "success" or "info".
  function showMessage(element, text, kind = "error") {
    element.className = `alert alert-${kind}`;
    element.textContent = text;
    element.hidden = false;
  }

  function showPageError(text) {
    const main = document.querySelector("main");
    if (main) main.prepend(h("p", { class: "alert alert-error", role: "alert" }, text));
  }

  let dialogCount = 0;

  // Asks the user to confirm, in a pop-up. Resolves to true if they click the confirm button.
  function confirmAction({ title, message, confirmLabel = "Delete", danger = true }) {
    return new Promise((resolve) => {
      const titleId = `dialog-${++dialogCount}`;
      const dialog = h("dialog", { class: "modal", "aria-labelledby": titleId },
        h("form", { method: "dialog", class: "modal-body" },
          h("h2", { id: titleId }, title),
          h("p", {}, message),
          h("div", { class: "modal-actions" },
            h("button", { type: "submit", value: "cancel", class: "btn btn-secondary" }, "Cancel"),
            h("button", { type: "submit", value: "confirm", class: danger ? "btn btn-danger" : "btn btn-primary" }, confirmLabel)
          )
        )
      );
      dialog.addEventListener("close", () => {
        dialog.remove();
        resolve(dialog.returnValue === "confirm");
      });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  // A pop-up form, e.g. for adding or editing a step.
  //   fields: [{ name, label, type, required, max, hint, options }]
  //     type: "text" (the default), "textarea", "select", "password",
  //           "checkboxes" (several choices, gives a list) or "switch" (one checkbox, gives true/false)
  //     options (select and checkboxes): [[value, label], ...]
  //   values: what the fields start with, e.g. { title: "Advising" }
  //   onSave(values): saves them. If it fails, its message is shown in the
  //   pop-up and the pop-up stays open, so nothing typed is lost.
  //   focusAfter(): optional, gives the element to put the keyboard focus on
  //   after saving (when the page was redrawn, the button that opened the pop-up is gone).
  function formDialog({ title, intro, fields, values = {}, saveLabel = "Save", onSave, focusAfter }) {
    const formId = `dialog-${++dialogCount}`;
    const inputs = {};
    const error = h("p", { class: "alert alert-error", role: "alert", hidden: true });
    const saveButton = h("button", { type: "submit", class: "btn btn-primary" }, saveLabel);

    const form = h("form", { class: "modal-body form" },
      h("h2", { id: `${formId}-title` }, title),
      intro ? h("p", { class: "muted" }, intro) : null,
      fields.map((field) => formField(field, values[field.name], inputs, formId)),
      error,
      h("div", { class: "modal-actions" },
        h("button", { type: "button", class: "btn btn-secondary", onclick: () => dialog.close() }, "Cancel"),
        saveButton
      )
    );
    const dialog = h("dialog", { class: "modal", "aria-labelledby": `${formId}-title` }, form);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      saveButton.disabled = true;
      error.hidden = true;
      try {
        await onSave(readForm(fields, inputs));
      } catch (err) {
        showMessage(error, err.message);
        saveButton.disabled = false;
        return;
      }
      dialog.close();
      const target = focusAfter && focusAfter();
      if (target) target.focus();
    });
    dialog.addEventListener("close", () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
  }

  function formField(field, value, inputs, formId) {
    const id = `${formId}-${field.name}`;
    const hintId = field.hint ? `${id}-hint` : null;
    const hint = field.hint ? h("p", { class: "hint", id: hintId }, field.hint) : null;

    if (field.type === "checkboxes") {
      const chosen = value || [];
      inputs[field.name] = field.options.map(([optionValue]) =>
        h("input", { type: "checkbox", value: optionValue, checked: chosen.includes(optionValue) }));
      return h("fieldset", { class: "field" },
        h("legend", {}, field.label),
        h("div", { class: "checks" }, field.options.map(([, optionLabel], index) =>
          h("label", { class: "check" }, inputs[field.name][index], optionLabel))),
        hint
      );
    }
    if (field.type === "switch") {
      inputs[field.name] = h("input", { type: "checkbox", id, checked: value !== false });
      return h("div", { class: "field" }, h("label", { class: "check", for: id }, inputs[field.name], field.label), hint);
    }

    let input;
    const common = { id, name: field.name, required: field.required, "aria-describedby": hintId };
    if (field.type === "textarea") {
      input = h("textarea", { ...common, maxlength: field.max, rows: "5" });
    } else if (field.type === "select") {
      input = h("select", common, field.options.map(([optionValue, optionLabel]) => h("option", { value: optionValue }, optionLabel)));
    } else {
      input = h("input", { ...common, type: field.type || "text", maxlength: field.max, autocomplete: field.autocomplete || "off" });
    }
    if (value !== undefined && value !== null) input.value = value;
    inputs[field.name] = input;
    return h("div", { class: "field" }, h("label", { for: id }, field.label), input, hint);
  }

  function readForm(fields, inputs) {
    const values = {};
    for (const field of fields) {
      const input = inputs[field.name];
      if (field.type === "checkboxes") values[field.name] = input.filter((box) => box.checked).map((box) => box.value);
      else if (field.type === "switch") values[field.name] = input.checked;
      else values[field.name] = input.value;
    }
    return values;
  }

  // A progress bar filled to percent (0-100). labelledBy: the id of its title.
  function progressBar(percent, labelledBy, valueText) {
    const fill = h("div", { class: "meter-fill" });
    fill.style.width = `${percent}%`;
    return h("div", {
      class: "meter-track", role: "progressbar", "aria-labelledby": labelledBy,
      "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(percent), "aria-valuetext": valueText
    }, fill);
  }

  function formatDate(value, empty = "-") {
    if (!value) return empty;
    return new Date(value).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
  }

  function formatDateTime(value, empty = "-") {
    if (!value) return empty;
    return new Date(value).toLocaleString("en-PH", {
      year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
    });
  }

  // Public pages (login, register, orientation) mark their top bar with
  // data-public. It shows the visitor links, or the user's own links if they
  // are already logged in.
  const publicBar = document.querySelector("#topbar[data-public]");
  if (publicBar) {
    getCurrentUser().then(renderTopbar, () => renderTopbar(null));
  }

  return {
    ENROLLEE_TYPES, ROLES,
    api, getCurrentUser, requirePage, renderTopbar, logOut,
    h, setContent, showMessage, showPageError, confirmAction, formDialog, progressBar, formatDate, formatDateTime
  };
})();
