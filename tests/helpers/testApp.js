// Shared by the test files: builds the app with fake database queries that keep
// everything in memory, so the tests never need MySQL. Each fake works like the
// real query file in server/models/ that it replaces.
const bcrypt = require("bcryptjs");
const request = require("supertest");
const { createApp, MODEL_NAMES } = require("../../server/app");

// Every test account has this password.
const PASSWORD = "Test@1234";
const PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4);

const ACCOUNTS = {
  student: { id: 1, full_name: "Test Student", email: "student@example.com", enrollee_type: "new", role: "student" },
  staff: { id: 2, full_name: "Test Staff", email: "staff@example.com", enrollee_type: null, role: "staff" },
  admin: { id: 3, full_name: "Test Admin", email: "admin@example.com", enrollee_type: null, role: "admin" }
};

// Like server/models/users.js.
function fakeUsers(accounts = Object.values(ACCOUNTS)) {
  const rows = accounts.map((account) => ({
    password_hash: PASSWORD_HASH,
    is_active: 1,
    created_at: new Date("2026-12-01T08:00:00"),
    last_login_at: null,
    ...account
  }));
  const sameEmail = (a, b) => a.toLowerCase() === b.toLowerCase();
  const byId = (id) => rows.find((row) => row.id === id);
  const withoutPassword = ({ password_hash, ...row }) => ({ ...row });

  return {
    rows,
    async findUserByEmail(email) {
      return rows.find((row) => sameEmail(row.email, email)) || null;
    },
    async findUserById(id) {
      const row = byId(id);
      return row ? withoutPassword(row) : null;
    },
    async createUser({ fullName, email, passwordHash, enrolleeType, role = "student" }) {
      if (rows.some((row) => sameEmail(row.email, email))) {
        throw Object.assign(new Error("Duplicate entry"), { code: "ER_DUP_ENTRY" });
      }
      const id = Math.max(0, ...rows.map((row) => row.id)) + 1;
      rows.push({
        id, full_name: fullName, email, password_hash: passwordHash, enrollee_type: enrolleeType || null,
        role, is_active: 1, created_at: new Date(), last_login_at: null
      });
      return id;
    },
    async recordLogin(id) {
      byId(id).last_login_at = new Date();
    },
    async listUsers() {
      return rows.map(withoutPassword).reverse();
    },
    async updateUser(id, { role, enrolleeType, isActive }) {
      Object.assign(byId(id), { role, enrollee_type: enrolleeType || null, is_active: isActive ? 1 : 0 });
    }
  };
}

// Like server/models/activity.js.
function fakeActivity() {
  const entries = [];
  return {
    entries,
    async log(userId, action, details = "") {
      entries.push({ user_id: userId || null, action, details: String(details).slice(0, 255), created_at: new Date() });
    }
  };
}

// Steps for the tests: three for new students (the last one has no checklist)
// and one for transferees. The test student is a new student.
function sampleSteps() {
  const step = (id, enrollee_type, step_order, title, requirements) => ({
    id, enrollee_type, step_order, title,
    instructions: `Instructions for ${title}.`, office: "Registrar's Office", location: "Main Building", hours: "Mon-Fri, 8:00 AM - 5:00 PM",
    requirements: requirements.map(([reqId, label], index) => ({ id: reqId, step_id: id, label, details: "", sort_order: index + 1 }))
  });
  return [
    step(11, "new", 1, "Submit documents", [[101, "Form 138"], [102, "PSA Birth Certificate"]]),
    step(12, "new", 2, "Advising", [[103, "Meet your adviser"]]),
    step(13, "new", 3, "Official Registration", []),
    step(21, "transferee", 1, "Transfer credentials", [[201, "Honorable Dismissal"]])
  ];
}

// Like server/models/steps.js.
function fakeSteps(rows = sampleSteps()) {
  const byOrder = (a, b) => a.step_order - b.step_order || a.id - b.id;
  const bySortOrder = (a, b) => a.sort_order - b.sort_order || a.id - b.id;
  const nextId = (list) => Math.max(100, ...list.map((row) => row.id)) + 1;
  const allRequirements = () => rows.flatMap((step) => step.requirements);
  const ofType = (enrolleeType) => rows.filter((step) => step.enrollee_type === enrolleeType).sort(byOrder);
  const withoutChecklist = ({ requirements, ...step }) => ({ ...step });

  return {
    rows,
    async getSteps(enrolleeType) {
      return ofType(enrolleeType).map((step) => ({ ...step, requirements: [...step.requirements].sort(bySortOrder) }));
    },
    async getStep(id) {
      const step = rows.find((row) => row.id === id);
      return step ? withoutChecklist(step) : null;
    },
    async createStep({ enrolleeType, title, instructions, office, location, hours }) {
      const id = nextId(rows);
      const step_order = Math.max(0, ...ofType(enrolleeType).map((step) => step.step_order)) + 1;
      rows.push({ id, enrollee_type: enrolleeType, step_order, title, instructions, office, location, hours, requirements: [] });
      return id;
    },
    async updateStep(id, fields) {
      Object.assign(rows.find((row) => row.id === id), fields);
    },
    async deleteStep(id) {
      rows.splice(rows.findIndex((row) => row.id === id), 1);
    },
    async moveStep(id, direction) {
      const step = rows.find((row) => row.id === id);
      const list = ofType(step.enrollee_type);
      const from = list.indexOf(step);
      const to = direction === "up" ? from - 1 : from + 1;
      if (to < 0 || to >= list.length) return;
      [list[from], list[to]] = [list[to], list[from]];
      list.forEach((row, index) => { row.step_order = index + 1; });
    },
    async getRequirement(id) {
      const requirement = allRequirements().find((row) => row.id === id);
      return requirement ? { ...requirement } : null;
    },
    async createRequirement(stepId, { label, details }) {
      const step = rows.find((row) => row.id === stepId);
      const id = nextId(allRequirements());
      const sort_order = Math.max(0, ...step.requirements.map((row) => row.sort_order)) + 1;
      step.requirements.push({ id, step_id: stepId, label, details, sort_order });
      return id;
    },
    async updateRequirement(id, fields) {
      Object.assign(allRequirements().find((row) => row.id === id), fields);
    },
    async deleteRequirement(id) {
      for (const step of rows) step.requirements = step.requirements.filter((row) => row.id !== id);
    }
  };
}

// Like server/models/progress.js.
function fakeProgress() {
  const completed = []; // { userId, stepId, completedAt }
  const checked = [];   // { userId, requirementId }
  const lastStep = new Map();
  const mine = (userId) => (row) => row.userId === userId;

  return {
    completed, checked, lastStep,
    async getProgress(userId) {
      return {
        completed: completed.filter(mine(userId)).map(({ stepId, completedAt }) => ({ stepId, completedAt })),
        checked: checked.filter(mine(userId)).map((row) => row.requirementId),
        lastStepId: lastStep.has(userId) ? lastStep.get(userId) : null
      };
    },
    async setRequirementChecked(userId, requirementId, isChecked) {
      const index = checked.findIndex((row) => row.userId === userId && row.requirementId === requirementId);
      if (isChecked && index === -1) checked.push({ userId, requirementId });
      if (!isChecked && index !== -1) checked.splice(index, 1);
    },
    async setStepCompleted(userId, stepId, isCompleted) {
      const index = completed.findIndex((row) => row.userId === userId && row.stepId === stepId);
      if (isCompleted && index === -1) completed.push({ userId, stepId, completedAt: new Date() });
      if (!isCompleted && index !== -1) completed.splice(index, 1);
    },
    async saveLastStep(userId, stepId) {
      lastStep.set(userId, stepId);
    }
  };
}

// Orientation items for the tests: two offices, a hidden policy and an FAQ.
function sampleOrientation() {
  const item = (id, category, title, sort_order, extra = {}) => ({
    id, category, title, body: `About ${title}.`, location: "", hours: "",
    audience: ["new"], keywords: "", sort_order, is_active: true, ...extra
  });
  return [
    item(1, "office", "Registrar's Office", 1, { location: "Main Building", hours: "Mon-Fri, 8:00 AM - 5:00 PM", keywords: "records tor" }),
    item(2, "office", "Cashier & Finance", 2, { keywords: "payment tuition", audience: ["new", "parents"] }),
    item(3, "policy", "Late enrollment", 1, { is_active: false }),
    item(4, "faq", "Where do I go first?", 1, { body: "Start with your adviser." })
  ];
}

// Like server/models/orientation.js.
function fakeOrientation(rows = sampleOrientation()) {
  const CATEGORY_ORDER = ["office", "policy", "faq"];
  return {
    rows,
    async listItems({ category, q, includeHidden = false } = {}) {
      const text = typeof q === "string" ? q.trim().toLowerCase() : "";
      return rows
        .filter((item) => includeHidden || item.is_active)
        .filter((item) => !CATEGORY_ORDER.includes(category) || item.category === category)
        .filter((item) => !text || [item.title, item.body, item.keywords, item.location].join(" ").toLowerCase().includes(text))
        .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.sort_order - b.sort_order || a.id - b.id)
        .map((item) => ({ ...item, audience: [...item.audience] }));
    },
    async getItem(id) {
      const item = rows.find((row) => row.id === id);
      return item ? { ...item, audience: [...item.audience] } : null;
    },
    async createItem({ isActive, ...fields }) {
      const id = Math.max(0, ...rows.map((row) => row.id)) + 1;
      const sort_order = Math.max(0, ...rows.filter((row) => row.category === fields.category).map((row) => row.sort_order)) + 1;
      rows.push({ id, ...fields, sort_order, is_active: isActive });
      return id;
    },
    async updateItem(id, { isActive, ...fields }) {
      Object.assign(rows.find((row) => row.id === id), fields, { is_active: isActive });
    },
    async deleteItem(id) {
      rows.splice(rows.findIndex((row) => row.id === id), 1);
    }
  };
}

// Like server/models/reports.js: the raw numbers for the usage reports, read
// from the other fakes. The real one reads the same tables in MySQL.
function fakeReports(models) {
  const DAY = 24 * 60 * 60 * 1000;
  // "2026-12-04" in the computer's time zone, like DATE_FORMAT in MySQL.
  const dayOf = (date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  return {
    async getReportData() {
      const now = Date.now();
      const accounts = models.users.rows || [];
      const entries = models.activity.entries || [];
      const today = dayOf(now);
      const shownDays = new Set(Array.from({ length: 14 }, (_, back) => dayOf(now - back * DAY)));

      const daily = new Map();
      for (const entry of entries) {
        const day = dayOf(entry.created_at);
        if (!shownDays.has(day)) continue;
        const key = `${day}|${entry.action}`;
        daily.set(key, (daily.get(key) || 0) + 1);
      }

      return {
        today,
        students: accounts.filter((row) => row.role === "student").map((row) => ({
          id: row.id,
          enrollee_type: row.enrollee_type,
          is_active: row.is_active,
          logged_in_this_week: row.last_login_at && now - new Date(row.last_login_at) <= 7 * DAY ? 1 : 0
        })),
        steps: [...(models.steps.rows || [])]
          .sort((a, b) => a.enrollee_type.localeCompare(b.enrollee_type) || a.step_order - b.step_order || a.id - b.id)
          .map((step) => ({ id: step.id, enrollee_type: step.enrollee_type })),
        completed: (models.progress.completed || []).map((row) => ({ user_id: row.userId, step_id: row.stepId })),
        daily: [...daily].map(([key, count]) => {
          const [day, action] = key.split("|");
          return { day, action, count };
        }),
        recent: entries.map((entry, index) => ({ entry, id: index + 1 })).reverse().slice(0, 15).map(({ entry, id }) => {
          const account = accounts.find((row) => row.id === entry.user_id);
          return {
            id, action: entry.action, details: entry.details, created_at: entry.created_at,
            full_name: account ? account.full_name : null, role: account ? account.role : null
          };
        })
      };
    }
  };
}

// The app with fakes for every model. Pass your own fake to replace one, e.g.
// createTestApp({ users: myUsers }). Returns { app, users, activity, ... }.
function createTestApp(fakes = {}) {
  const models = {
    users: fakeUsers(), activity: fakeActivity(), steps: fakeSteps(), progress: fakeProgress(),
    orientation: fakeOrientation(),
    ...fakes
  };
  if (!models.reports) models.reports = fakeReports(models);
  const missing = MODEL_NAMES.filter((name) => !models[name]);
  if (missing.length > 0) {
    throw new Error(`tests/helpers/testApp.js has no fake for: ${missing.join(", ")}. Add one, so the tests don't use the real database.`);
  }
  return { app: createApp({ ...models, sessionSecret: "test-secret" }), ...models };
}

// A logged-in browser for one of the test accounts: "student", "staff" or "admin".
async function logInAs(app, role) {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/login").send({ email: ACCOUNTS[role].email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`Could not log in as ${role}: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

module.exports = {
  PASSWORD, ACCOUNTS, sampleSteps, sampleOrientation,
  fakeUsers, fakeActivity, fakeSteps, fakeProgress, fakeOrientation, fakeReports,
  createTestApp, logInAs
};
