// Usage Reports page, for admins: how many students use the system, how far
// they are in their enrollment, and what happened recently. The numbers come
// from server/usageReport.js.
// Chart rules used here: one colour for the bars (--chart in style.css), text
// in the normal text colours, and every number can also be read without a
// mouse: in the lists and tables, or with the arrow keys on a chart.
(async () => {
  const { h, api, ENROLLEE_TYPES, ROLES } = App;

  const ACTIONS = {
    login: "Logged in",
    register: "Created an account",
    step_completed: "Completed a step",
    content_changed: "Changed content",
    account_changed: "Changed an account"
  };
  // The three small charts of the last 14 days, and the words for their numbers.
  const DAILY_CHARTS = [
    { key: "logins", title: "Logins", one: "login", many: "logins" },
    { key: "stepsCompleted", title: "Steps completed", one: "step completed", many: "steps completed" },
    { key: "registrations", title: "New accounts", one: "new account", many: "new accounts" }
  ];

  const user = await App.requirePage("admin");
  if (!user) return;

  const holder = document.getElementById("report");
  try {
    const report = await api("/api/admin/reports");
    App.setContent(holder,
      h("h2", { class: "section-title" }, "Students"),
      statTiles(report.totals),
      h("div", { class: "grid-2" },
        meterCard("byType", "By student type", report.byType, report.totals.students),
        meterCard("stages", "How far they are", report.stages, report.totals.students)),
      h("h2", { class: "section-title" }, "Activity in the last 14 days"),
      h("div", { class: "chart-grid" }, DAILY_CHARTS.map((chart) => columnChart(chart, report.daily))),
      dailyTable(report.daily),
      h("h2", { class: "section-title" }, "Recent activity"),
      recentTable(report.recent)
    );
  } catch (err) {
    App.showMessage(document.getElementById("pageMessage"), err.message);
  }
  holder.removeAttribute("aria-busy");

  // ---------- Students ----------

  function statTiles({ students, loggedInThisWeek, finished, averageProgress }) {
    const tile = (label, value, note) => h("div", { class: "card stat" },
      h("p", { class: "stat-label" }, label),
      h("p", { class: "stat-value" }, value),
      h("p", { class: "stat-note" }, note));
    return h("div", { class: "stat-row" },
      tile("Student accounts", number(students), "that can log in"),
      tile("Logged in this week", number(loggedInThisWeek), "in the last 7 days"),
      tile("Finished every step", number(finished), `of ${number(students)} ${students === 1 ? "student" : "students"}`),
      tile("Average progress", `${averageProgress}%`, "of their steps done"));
  }

  // A list of names with a bar and a number each. The bar shows the share of
  // all students, so a full bar would mean every student.
  function meterCard(id, title, rows, total) {
    return h("section", { class: "card", "aria-labelledby": `${id}Title` },
      h("h3", { class: "chart-title", id: `${id}Title` }, title),
      h("ul", { class: "meter-list" }, rows.map((row) => {
        const share = total > 0 ? Math.round((row.count / total) * 100) : 0;
        const fill = h("span", { class: "bar-fill" });
        fill.style.width = `${share}%`;
        return h("li", {},
          h("span", { class: "meter-name" }, row.label),
          h("span", { class: "bar-track", "aria-hidden": "true" }, fill),
          h("span", { class: "figure" }, number(row.count), h("span", { class: "muted" }, ` · ${share}%`)));
      }))
    );
  }

  // ---------- Activity in the last 14 days ----------

  // A column for each day. Hovering or focusing a column shows its number;
  // the left and right arrow keys move between the days.
  function columnChart({ key, title, one, many }, daily) {
    const values = daily.map((day) => day[key]);
    const max = Math.max(0, ...values);
    const ticks = ticksFor(max);
    const top = ticks[ticks.length - 1] || 1;
    const total = values.reduce((sum, value) => sum + value, 0);
    const peak = max > 0 ? values.lastIndexOf(max) : -1; // the only column with its number on top
    const amount = (value) => `${number(value)} ${value === 1 ? one : many}`;
    const tip = h("div", { class: "chart-tip", "aria-hidden": "true", hidden: true });

    const columns = daily.map((day, index) => {
      const bar = h("span", { class: "chart-bar" });
      bar.style.height = `${(values[index] / top) * 100}%`;
      if (values[index] > 0) bar.style.minHeight = "2px";
      return h("div", {
        class: "chart-col", role: "img", tabindex: index === daily.length - 1 ? "0" : "-1",
        "aria-label": `${longDay(day.day)}: ${amount(values[index])}`,
        onpointerenter: () => showTip(index),
        onpointerleave: hideTip,
        onfocus: () => showTip(index),
        onblur: hideTip,
        onkeydown: (event) => moveFocus(event, index)
      }, index === peak ? h("span", { class: "chart-cap" }, number(max)) : null, bar);
    });

    function showTip(index) {
      App.setContent(tip, h("strong", {}, amount(values[index])), h("span", {}, longDay(daily[index].day)));
      tip.hidden = false;
      const column = columns[index];
      const half = tip.offsetWidth / 2;
      const center = column.offsetLeft + column.offsetWidth / 2;
      const above = column.querySelector(".chart-bar").offsetHeight + (index === peak ? 22 : 8);
      tip.style.left = `${Math.min(Math.max(center, half), column.parentElement.offsetWidth - half)}px`;
      tip.style.bottom = `${above}px`;
    }

    function hideTip() {
      tip.hidden = true;
    }

    function moveFocus(event, index) {
      const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: columns.length - 1 }[event.key];
      if (to === undefined || !columns[to]) return;
      event.preventDefault();
      columns[index].tabIndex = -1;
      columns[to].tabIndex = 0;
      columns[to].focus();
    }

    return h("figure", { class: "card chart" },
      h("figcaption", { class: "chart-head" },
        h("span", { class: "chart-title" }, title),
        h("span", { class: "chart-total" }, `${amount(total)} in all`)),
      h("div", { class: "chart-plot" },
        ticks.map((tick) => gridLine(tick, top)),
        h("div", { class: "chart-columns", role: "group", "aria-label": `${title} per day` }, columns),
        max === 0 ? h("p", { class: "chart-empty" }, `No ${many} yet`) : null,
        tip),
      h("div", { class: "chart-x", "aria-hidden": "true" },
        h("span", {}, shortDay(daily[0].day)),
        h("span", {}, "Today"))
    );
  }

  function gridLine(tick, top) {
    const line = h("div", { class: tick === 0 ? "chart-line is-base" : "chart-line", "aria-hidden": "true" },
      h("span", { class: "chart-tick" }, number(tick)));
    line.style.bottom = `${(tick / top) * 100}%`;
    return line;
  }

  // Round numbers for the side of a chart: 0, 5, 10 when the busiest day had 7.
  function ticksFor(max) {
    if (max <= 0) return [0];
    const rough = max / 3;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = Math.max(1, [1, 2, 5, 10].map((times) => times * power).find((size) => size >= rough));
    const ticks = [];
    for (let tick = 0; tick < max + step; tick += step) ticks.push(tick);
    return ticks;
  }

  // The same numbers as the three charts, for anyone who can't use them.
  function dailyTable(daily) {
    return h("details", { class: "table-twin" },
      h("summary", {}, "Show these numbers as a table"),
      h("div", { class: "table-wrap" },
        h("table", { class: "data" },
          h("caption", { class: "visually-hidden" }, "Activity per day in the last 14 days"),
          h("thead", {}, h("tr", {},
            h("th", { scope: "col" }, "Day"),
            DAILY_CHARTS.map((chart) => h("th", { scope: "col", class: "num" }, chart.title)))),
          h("tbody", {}, daily.map((day) => h("tr", {},
            h("th", { scope: "row" }, longDay(day.day)),
            DAILY_CHARTS.map((chart) => h("td", { class: "num" }, number(day[chart.key]))))))
        )));
  }

  // ---------- Recent activity ----------

  function recentTable(recent) {
    if (recent.length === 0) return h("p", { class: "empty-state" }, "Nothing has happened yet.");
    return h("div", { class: "table-wrap" },
      h("table", { class: "data wide" },
        h("caption", { class: "visually-hidden" }, "Recent activity, newest first"),
        h("thead", {}, h("tr", {},
          h("th", { scope: "col" }, "When"),
          h("th", { scope: "col" }, "Who"),
          h("th", { scope: "col" }, "What happened"))),
        h("tbody", {}, recent.map((entry) => {
          const details = detailsOf(entry);
          return h("tr", {},
            h("td", { class: "nowrap" }, App.formatDateTime(entry.at)),
            h("td", {},
              h("span", { class: "cell-main" }, entry.name),
              entry.role ? h("span", { class: "cell-sub" }, ROLES[entry.role]) : null),
            h("td", {},
              h("span", { class: "cell-main" }, ACTIONS[entry.action] || entry.action),
              details ? h("span", { class: "cell-sub" }, details) : null));
        }))
      ));
  }

  function detailsOf(entry) {
    if (entry.action === "register") return ENROLLEE_TYPES[entry.details] ? `As a ${ENROLLEE_TYPES[entry.details]}` : "";
    return entry.details;
  }

  // ---------- Numbers and dates ----------

  function number(value) {
    return Number(value).toLocaleString("en-PH");
  }

  // "2026-12-04" is a day in the school's time zone, not a moment in UTC.
  function asDate(day) {
    return new Date(`${day}T00:00:00`);
  }

  function longDay(day) {
    return asDate(day).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });
  }

  function shortDay(day) {
    return asDate(day).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  }
})();
