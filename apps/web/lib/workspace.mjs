// Transitional browser workspace. Each mount owns its state, listeners and timers.
import { createIcons, icons } from "lucide";
import katex from "katex";
import { marked } from "marked";
import createDOMPurify from "dompurify";

export function mountDesk(COURSES) {
  const DOMPurify = createDOMPurify(window);
  const life = new window.AbortController();
  const listen = (target, kind, handler, options = {}) =>
    target.addEventListener(kind, handler, { ...options, signal: life.signal });

  // App

  const $ = (q, r = document) => r.querySelector(q),
    $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (x) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[x],
    );
  const uid = () => crypto.randomUUID(),
    now = () => Date.now();
  const lights = {
    ml: ["network", "#8cbaff"],
    math: ["sigma", "#83d6bc"],
    cs: ["square-terminal", "#f4a873"],
    data: ["chart-no-axes-combined", "#c0a0f1"],
    ai: ["brain-circuit", "#ed94b7"],
  };
  const themes = {
    midnight: "Midnight",
    forest: "Evergreen",
    plum: "Aubergine",
    day: "Daylight",
  };
  const fontMap = {
    Serif: '"Source Serif", Georgia,serif',
    Sans: '"DM Sans",Arial,sans',
    Classic: "Georgia,serif",
    Mono: "ui-monospace,monospace",
  };
  function defaults() {
    return {
      name: "Local Reader",
      theme: "midnight",
      scene: "sanctuary",
      deskStyle: "minimal",
      accent: "#efcc93",
      font: "Serif",
      size: 19,
      width: 720,
      spacing: 1.8,
      grid: true,
      collapsed: false,
      volume: 32,
      duration: 25,
    };
  }
  function seed() {
    const t = now(),
      last = {
        gnn: t - 840000,
        pca: t - 3600000,
        n1: t - 7200000,
        eigen: t - 18000000,
        graphs: t - 86400000,
        bayes: t - 95000000,
      };
    return {
      prefs: defaults(),
      extra: [],
      recent: last,
      active: "gnn",
      done: ["linear", "neural", "eigen", "bayes", "graphs", "covariance"],
      saved: ["eigen", "pca"],
      scroll: {},
      checks: {},
      marks: [],
      notes: [
        {
          id: "n1",
          title: "Why normalize by degree?",
          sid: "ml",
          ref: "gnn",
          text: "If two nodes receive the same message from every neighbor, the sum grows with the degree. The mean stays constant.\n\nWhen is the number of neighbors itself a useful signal?",
          date: last.n1,
        },
        {
          id: "n2",
          title: "Geometric intuition for PCA",
          sid: "data",
          ref: "pca",
          text: "For centered data, a unit direction with the largest projected variance is a leading eigenvector of the covariance matrix.",
          date: last.pca,
        },
      ],
      resources: [],
      cards: [
        [
          "eigen",
          "What is special about an eigenvector?",
          "A linear map takes this nonzero vector to a scalar multiple of itself. That scalar can be zero.",
        ],
        [
          "gnn",
          "Can a mean aggregator tell {2, 4} from {3, 3}?",
          "No. Both produce 3. A different aggregation or transformation may retain the distinction.",
        ],
        [
          "bayes",
          "What normalizes a Bayesian posterior?",
          "The marginal probability or density of the evidence, obtained by averaging the likelihood over the prior.",
        ],
        [
          "graphs",
          "How does one undirected edge change the degree sum?",
          "It adds two, one at each endpoint.",
        ],
      ].map(([ref, front, back]) => ({
        id: uid(),
        ref,
        front,
        back,
        example: true,
        due: 0,
        days: 0,
      })),
      demo: true,
      exampleSeed: {
        recent: { ...last },
        saved: ["eigen", "pca"],
        done: ["linear", "neural", "eigen", "bayes", "graphs", "covariance"],
      },
    };
  }
  let db,
    S,
    route = "",
    key = "",
    filter = "",
    sideOpen = false,
    sessionFocus = false,
    toastId,
    readerURL = "";
  const app = $("#app"),
    modal = $("#modal");
  $(".skip").onclick = (e) => {
    e.preventDefault();
    $("main")?.focus();
  };
  const subjects = () => [...S.extra, ...COURSES],
    sub = (id) => subjects().find((a) => a.id === id),
    lessons = () =>
      subjects().flatMap((c) =>
        c.lessons.map((l) => ({ ...l, sid: c.id, kind: "Lesson" })),
      ),
    resources = () => S.resources.map((x) => ({ ...x, kind: x.type })),
    notes = () => S.notes.map((x) => ({ ...x, kind: "Note" })),
    all = () => [...lessons(), ...resources(), ...notes()],
    get = (id) => all().find((x) => x.id === id),
    due = () => S.cards.filter((x) => x.due <= now()),
    isNote = (x) => x.kind === "Note",
    isLesson = (x) => x.kind === "Lesson",
    palette = (id) => lights[sub(id)?.cover || id] || lights.ml;
  const icon = (name, size = 18) =>
    '<i data-lucide="' +
    name +
    '" width="' +
    size +
    '" height="' +
    size +
    '" stroke-width="1.7" aria-hidden="true"></i>';
  const btn = (a, content, cls = "", title = "", more = "") =>
    '<button type="button" data-act="' +
    a +
    '" class="' +
    cls +
    '" ' +
    (title
      ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"'
      : "") +
    " " +
    more +
    ">" +
    content +
    "</button>";
  const ib = (a, i, title, cls = "") => btn(a, icon(i), "ico " + cls, title);
  const tag = (id, label) =>
    '<span class="subject-tag" style="--sc:' +
    palette(id)[1] +
    '">' +
    icon(palette(id)[0], 16) +
    esc(label || sub(id)?.title) +
    "</span>";
  const blank = (title, info) =>
    '<div class="blank">' +
    icon("book-open", 30) +
    "<h3>" +
    esc(title) +
    "</h3><p>" +
    esc(info) +
    "</p></div>";
  const glyphs = () => createIcons({ icons });
  function toast(t) {
    let n = $("#toast");
    n.textContent = t;
    n.classList.add("up");
    clearTimeout(toastId);
    toastId = setTimeout(() => n.classList.remove("up"), 3200);
  }
  // Skip writes from stale tabs. A newer notebook must not be lost to an old scroll position.
  let saving = false,
    pendingSave = false,
    stale = false;
  // Protect user edits until IndexedDB confirms the final queued transaction.
  // Reading progress alone should never interrupt navigation.
  let unsavedEdit = false;
  listen(window, "beforeunload", (event) => {
    if (!unsavedEdit) return;
    event.preventDefault();
    event.returnValue = true;
  });
  function save(userEdit = true) {
    if (userEdit) unsavedEdit = true;
    if (stale) {
      toast("Updated in another tab. Reload before editing.");
      return;
    }
    if (saving) {
      pendingSave = true;
      return;
    }
    if (!db) {
      toast("Temporary session only. Export before closing.");
      return;
    }
    try {
      saving = true;
      app.dataset.saveState = "saving";
      let tr = db.transaction("desk", "readwrite"),
        store = tr.objectStore("desk"),
        check = store.get("revision");
      check.onsuccess = () => {
        if ((check.result || 0) !== (S.revision || 0)) {
          stale = true;
          tr.abort();
          showStale();
          return;
        }
        S.revision = (S.revision || 0) + 1;
        store.put(S, "workspace");
        store.put(S.revision, "revision");
      };
      tr.onabort = () => {
        saving = false;
        app.dataset.saveState = "failed";
        if (life.signal.aborted) {
          db?.close();
          return;
        }
        if (!stale) {
          if (check.result !== undefined) S.revision = check.result;
          toast("Storage full. Export your workspace to keep changes.");
        }
      };
      tr.oncomplete = () => {
        saving = false;
        if (pendingSave) {
          pendingSave = false;
          save(false);
        } else {
          unsavedEdit = false;
          app.dataset.saveState = "saved";
          if (life.signal.aborted) db?.close();
        }
      };
    } catch {
      saving = false;
      app.dataset.saveState = "failed";
      toast("Changes could not be saved. Please export.");
    }
  }
  function showStale() {
    if ($("#changed")) return;
    let notice = document.createElement("div");
    notice.id = "changed";
    notice.innerHTML =
      "Updated in another tab. Reload to save further changes. " +
      btn("backup", "Export this copy", "secondary") +
      '<button class="primary">Reload</button>';
    $("button.primary", notice).onclick = () => location.reload();
    document.body.append(notice);
  }
  // Earlier workspaces stored the Alpine scene even if it was never chosen.
  function deskPreference(prefs) {
    return (
      prefs.deskStyle ??
      (["library", "custom"].includes(prefs.scene) ? "illustrated" : "minimal")
    );
  }
  async function init() {
    try {
      S = await new Promise((ok, no) => {
        let r = indexedDB.open("study-os-workspace", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("desk");
        r.onerror = no;
        r.onsuccess = () => {
          db = r.result;
          let v = db.transaction("desk").objectStore("desk").get("workspace");
          v.onsuccess = () => ok(v.result);
          v.onerror = no;
        };
      });
    } catch {
      toast("Local storage disabled. This session is temporary.");
    }
    if (life.signal.aborted) {
      db?.close();
      return;
    }
    if (!S) {
      S = seed();
      save(false);
    }
    S.prefs.deskStyle = deskPreference(S.prefs);
    for (const [id, o] of Object.entries(S.subjectEdits || {}))
      if (sub(id)) Object.assign(sub(id), o);
    navigate();
    listen(window, "hashchange", navigate);
  }
  function apply() {
    let p = S.prefs,
      d = document.documentElement;
    d.dataset.theme = p.theme;
    for (let [k, v] of Object.entries({
      accent: p.accent,
      reader: fontMap[p.font],
      size: p.size + "px",
      measure: p.width + "px",
      leading: p.spacing,
      scene:
        p.scene === "custom"
          ? 'url("' + p.image + '")'
          : p.scene === "plain"
            ? "none"
            : 'url("/assets/' + p.scene + '.webp")',
    }))
      d.style.setProperty("--" + k, v);
    document.body.classList.toggle("collapsed", p.collapsed);
    document.body.classList.toggle("focused", sessionFocus);
    let focusButton = $("[data-act=focus]");
    if (focusButton) {
      focusButton.setAttribute("aria-pressed", String(sessionFocus));
      focusButton.innerHTML = icon(sessionFocus ? "minimize" : "maximize");
      glyphs();
    }
  }
  function go(path) {
    closeModal();
    sideOpen = false;
    if (location.hash === "#" + path) navigate();
    else location.hash = path;
  }
  function navigate() {
    if (location.hash === "#content") {
      if ($("main")) {
        $("main").focus();
        return;
      }
    }
    closeModal();
    if (readerURL) {
      URL.revokeObjectURL(readerURL);
      readerURL = "";
    }
    let [r, k, b] = location.hash.slice(1).split("/");
    route = r || "desk";
    key = k || "";
    filter = b && sub(b) ? b : "";
    if (
      ![
        "desk",
        "subjects",
        "course",
        "library",
        "notebook",
        "review",
        "read",
        "saved",
      ].includes(route) ||
      (route === "course" && !sub(key)) ||
      (route === "read" && !get(key))
    )
      route = "desk";
    sessionFocus = false;
    sideOpen = false;
    if (route === "read") {
      let x = get(key);
      if (isNote(x)) {
        go("notebook/" + x.id);
        return;
      }
      S.active = key;
      S.recent[key] = now();
      save(false);
    }
    render();
    window.scrollTo(0, 0);
    if (route === "read" && S.scroll[key]) window.scrollTo(0, S.scroll[key]);
    if (route === "notebook" && S.notes.some((x) => x.id === key))
      editNote(key);
  }
  function render() {
    apply();
    let home = route === "desk";
    let x = route === "read" ? get(key) : null;
    let name = {
      desk: "Study desk",
      subjects: "Subjects",
      course: sub(key)?.title,
      library: "Library",
      notebook: "Notebook",
      review: "Review",
      read: x?.title,
      saved: "Bookmarks",
    }[route];
    document.title = name + " · Study OS";
    let head = topbar(name, x);
    let body = home
      ? desk(head)
      : route === "read"
        ? reader(x)
        : route === "course"
          ? coursePage(sub(key))
          : route === "subjects"
            ? subjectList()
            : route === "review"
              ? reviewPage()
              : collection();
    app.innerHTML =
      sidebar(x) +
      '<main id="content" tabindex="-1">' +
      (home ? "" : head) +
      body +
      '</main><div class="veil" data-act="menu"></div>';
    document.body.classList.toggle("drawer", sideOpen);
    glyphs();
    if (x) readerEvents(x);
    updateClock();
  }
  function sidebar(x) {
    let nav = (id, i, title, count) =>
      btn(
        "go:" + id,
        icon(i, 19) +
          title +
          (count ? '<span class="count">' + count + "</span>" : ""),
        "nav " + (route === id ? "active" : ""),
      );
    return (
      '<aside id="side"><div class="brand">' +
      btn("go:desk", '<img src="assets/logo.svg" alt="">Study OS', "logo") +
      ib("menu", "x", "Close menu", "onlysmall") +
      "</div>" +
      btn(
        "search",
        icon("search") + 'Search<span class="keys">⌘ K</span>',
        "searchbar",
      ) +
      "<nav>" +
      nav("desk", "layout-dashboard", "Study desk") +
      nav("library", "library-big", "Library") +
      nav("notebook", "notebook-pen", "Notebook") +
      nav("review", "layers-3", "Review", due().length) +
      nav("saved", "bookmark", "Bookmarks") +
      '<a class="nav desk-link" href="/atlas">' +
      icon("map", 19) +
      "Lesson Atlas</a></nav>" +
      '<div class="sideheading">' +
      btn("go:subjects", "Subjects") +
      ib("addsubject", "plus", "Add subject") +
      '</div><div class="subject-nav">' +
      subjects()
        .map((s) =>
          btn(
            "go:course/" + s.id,
            tag(s.id),
            "nav " + (key === s.id || x?.sid === s.id ? "active" : ""),
          ),
        )
        .join("") +
      "</div>" +
      '<div class="sideend">' +
      btn("import", icon("import") + "Import resource", "nav") +
      btn("appearance", icon("palette") + "Appearance", "nav") +
      btn(
        "settings",
        '<span class="avatar">' +
          esc(
            S.prefs.name
              .split(/\s+/)
              .slice(0, 2)
              .map((x) => x[0])
              .join(""),
          ) +
          "</span><span>" +
          esc(S.prefs.name) +
          "</span>" +
          icon("settings-2"),
        "profile",
        "Profile and settings",
      ) +
      "</div></aside>"
    );
  }
  function topbar(name, x) {
    return (
      '<header class="topbar"><div class="crumbs">' +
      ib("menu", "panel-left", "Toggle sidebar", "toggle") +
      "<b></b>" +
      (x
        ? btn("go:course/" + x.sid, esc(sub(x.sid).title), "crumb") +
          icon("chevron-right", 14) +
          "<span>" +
          esc(x.kind) +
          "</span>"
        : esc(name)) +
      '</div><div class="tools">' +
      (x
        ? ib("appearance", "type", "Reading preferences") +
          ib(
            "focus",
            sessionFocus ? "minimize" : "maximize",
            "Toggle focused reading",
          )
        : "") +
      btn(
        "ambient",
        icon("headphones") + "<span>Ambience</span>" + icon("chevron-down", 15),
        "glass sound " + (audioSource ? "on" : ""),
        "Ambience",
      ) +
      btn(
        "timer",
        icon("timer") + '<span id="time"></span>',
        "glass timer",
        "Focus timer",
      ) +
      "</div></header>"
    );
  }
  const recentItems = () =>
      Object.keys(S.recent)
        .sort((a, b) => S.recent[b] - S.recent[a])
        .map(get)
        .filter(Boolean),
    savedItems = () => S.saved.map(get).filter(Boolean);
  function desk(head) {
    const x = get(S.active) || get("gnn"),
      s = sub(x.sid);
    const illustrated = S.prefs.deskStyle === "illustrated",
      scenic = illustrated && S.prefs.scene !== "plain";
    const info = isLesson(x)
      ? "Lesson " +
        (s.lessons.findIndex((l) => l.id === x.id) + 1) +
        " of " +
        s.lessons.length
      : esc(x.kind);
    const summary =
      '<div class="eyebrow"><span></span>Continue studying</div><h1>' +
      esc(x.title) +
      "</h1>" +
      '<div class="hero-meta"><span>' +
      esc(s.title) +
      "</span><em></em><span>" +
      info +
      "</span></div>";
    const actions =
      '<div class="row heroactions">' +
      btn(
        "open:" + x.id,
        icon("play", 16) + (isLesson(x) ? "Resume lesson" : "Resume reading"),
        "primary resume",
      ) +
      bookmark(x, scenic ? "round" : "desk-bookmark") +
      "</div>";
    const intro = scenic
      ? '<section class="hero">' +
        head +
        '<div class="heroin">' +
        summary +
        actions +
        "</div></section>"
      : head +
        '<div class="desk-wrap"><section class="desk-resume"><div class="desk-title">' +
        summary +
        "</div>" +
        actions +
        "</section></div>";
    return (
      intro +
      '<div class="wrap home"><div class="sectiontitle"><h2>My subjects</h2>' +
      btn("go:subjects", "View all " + icon("chevron-right", 15), "quiet") +
      "</div>" +
      cards(subjects().slice(0, 4), illustrated) +
      '<div class="sectiontitle recent"><h2>Recently opened</h2>' +
      btn("go:library", "View library " + icon("chevron-right", 15), "quiet") +
      "</div>" +
      rows(recentItems().slice(0, 6)) +
      "</div>"
    );
  }
  function progress(s) {
    let list = [...s.lessons, ...S.resources.filter((r) => r.sid === s.id)],
      n = list.filter((l) => S.done.includes(l.id)).length;
    return {
      n,
      total: list.length,
      percent: list.length ? Math.round((n / list.length) * 100) : 0,
    };
  }
  function cards(list, showCovers = true) {
    const layout =
      (S.prefs.grid ? "" : " compact") + (showCovers ? "" : " simple-cards");
    return (
      '<div class="cards' +
      layout +
      '">' +
      list
        .map((s) => {
          const { n, total, percent } = progress(s),
            [symbol, color] = palette(s.id);
          const unit =
            total === 1
              ? "item"
              : S.resources.some((r) => r.sid === s.id)
                ? "items"
                : "lessons";
          const cover = showCovers
            ? '<img alt="" src="assets/' + (s.cover || s.id) + '.svg">'
            : "";
          const marker = showCovers
            ? ""
            : '<span class="desk-symbol">' + icon(symbol, 22) + "</span>";
          return (
            '<button class="course-card" data-act="go:course/' +
            s.id +
            '" style="--sc:' +
            color +
            '">' +
            cover +
            '<div class="cardbody">' +
            marker +
            "<h3>" +
            esc(s.title) +
            '</h3><div class="cardcaption">' +
            n +
            " of " +
            total +
            " " +
            unit +
            "<span>" +
            percent +
            '%</span></div><div class="track"><i style="width:' +
            percent +
            '%"></i></div></div></button>'
          );
        })
        .join("") +
      "</div>"
    );
  }
  function bookmark(x, cls = "") {
    let on = S.saved.includes(x.id);
    return ib(
      "save:" + x.id,
      "bookmark",
      on ? "Remove bookmark" : "Bookmark",
      cls + (on ? " marked" : ""),
    );
  }
  function relative(t) {
    let n = Math.max(0, now() - t) / 60000;
    return n < 1
      ? "Just now"
      : n < 60
        ? Math.floor(n) + " min ago"
        : n < 1440
          ? Math.floor(n / 60) + " hr ago"
          : n < 2880
            ? "Yesterday"
            : new Date(t).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              });
  }
  const itemIcon = (x) =>
    isNote(x)
      ? "notebook-pen"
      : isLesson(x)
        ? "book-open"
        : x.kind === "Link"
          ? "link"
          : "file-text";
  function rows(list, scope = "recent") {
    if (!list.length)
      return blank(
        "Nothing here yet",
        scope === "saved"
          ? "Bookmark lessons, notes or resources to find them here."
          : "New material will appear here.",
      );
    return (
      '<div class="items">' +
      list
        .map(
          (x) =>
            '<div class="item"><button class="openrow" data-act="open:' +
            x.id +
            '"><span class="thumb ' +
            (isNote(x) ? "note" : isLesson(x) ? "" : "file") +
            '">' +
            icon(itemIcon(x), 19) +
            '</span><span class="itemtitle">' +
            esc(x.title) +
            '</span><span class="inrow">' +
            tag(x.sid) +
            '</span><span class="kind">' +
            esc(x.kind) +
            '</span><span class="date">' +
            (scope === "recent"
              ? relative(S.recent[x.id])
              : S.done.includes(x.id)
                ? "Complete"
                : x.date
                  ? relative(x.date)
                  : S.recent[x.id]
                    ? "In progress"
                    : "") +
            "</span></button>" +
            bookmark(x) +
            "</div>",
        )
        .join("") +
      "</div>"
    );
  }
  function pageTitle(title, desc, act = "") {
    return (
      '<div class="pagehead"><div><h1>' +
      esc(title) +
      "</h1><p>" +
      esc(desc) +
      "</p></div>" +
      act +
      "</div>"
    );
  }
  function subjectList() {
    return (
      '<div class="wrap page">' +
      pageTitle(
        "My subjects",
        "Choose a subject to pick up where you left off.",
        btn("addsubject", icon("plus") + "New subject", "primary"),
      ) +
      cards(subjects()) +
      "</div>"
    );
  }
  function coursePage(s) {
    let rr = resources().filter((r) => r.sid === s.id),
      ln = lessons().filter((l) => l.sid === s.id),
      n = notes().filter((x) => x.sid === s.id);
    return (
      '<div class="wrap page"><div class="coverheader"><img src="assets/' +
      (s.cover || s.id) +
      '.svg" alt=""><div><h1>' +
      esc(s.title) +
      "</h1><p>" +
      ln.length +
      " lessons · " +
      rr.length +
      " resources · " +
      n.length +
      ' notes</p><div class="row">' +
      btn("import:" + s.id, icon("plus") + "Add material", "primary") +
      btn("newnote:" + s.id, icon("pen-line") + "New note", "secondary") +
      ib("subjectedit:" + s.id, "settings-2", "Edit subject") +
      "</div></div></div>" +
      (ln.length
        ? '<h2>Learning path</h2><div class="pathlist">' +
          ln
            .map((l) =>
              btn(
                "open:" + l.id,
                icon(S.done.includes(l.id) ? "check-circle-2" : "circle", 22) +
                  "<span><h3>" +
                  esc(l.title) +
                  "</h3><p>" +
                  esc(l.summary) +
                  "</p></span>" +
                  icon("chevron-right"),
                "pathitem " + (S.done.includes(l.id) ? "passed" : ""),
              ),
            )
            .join("") +
          "</div>"
        : "") +
      '<div class="sectiontitle"><h2>Resources</h2>' +
      btn("import:" + s.id, icon("import", 16) + "Import", "quiet") +
      "</div>" +
      rows(rr, "course") +
      (n.length ? "<h2>Notes</h2>" + rows(n, "course") : "") +
      "</div>"
    );
  }
  function selectSubject(id, any = false) {
    return (
      '<select aria-label="Subject" name="sid" ' +
      (any ? 'id="filter"' : "") +
      ">" +
      (any ? '<option value="">All subjects</option>' : "") +
      subjects()
        .map(
          (s) =>
            '<option value="' +
            s.id +
            '" ' +
            (id === s.id ? "selected" : "") +
            ">" +
            esc(s.title) +
            "</option>",
        )
        .join("") +
      "</select>"
    );
  }
  function collection() {
    let lib = route === "library",
      nb = route === "notebook";
    return (
      '<div class="wrap page">' +
      pageTitle(
        lib ? "Library" : nb ? "Notebook" : "Bookmarks",
        lib
          ? "Lessons and resources from all your subjects."
          : nb
            ? "Your notes, questions and saved passages."
            : "Return to the material you saved.",
        lib
          ? btn(
              "import:" + filter,
              icon("import") + "Import resource",
              "primary",
            )
          : nb
            ? btn("newnote:" + filter, icon("plus") + "New note", "primary")
            : "",
      ) +
      '<div class="row filterline">' +
      selectSubject(filter, true) +
      (lib
        ? '<select id="typefilter" aria-label="Type"><option>All materials</option><option>Lessons</option><option>Resources</option></select>'
        : "") +
      '<div class="inputwrap">' +
      icon("search", 17) +
      '<input type="search" id="quick" placeholder="Filter by keyword" aria-label="Filter by keyword"></div></div><div id="results">' +
      results() +
      "</div></div>"
    );
  }
  function matches(x, q) {
    return [
      x.title,
      x.text,
      x.summary,
      x.quote,
      x.sections
        ?.map((s) => s.heading + " " + s.body + " " + s.detail)
        .join(" "),
      sub(x.sid)?.title,
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase().trim());
  }
  function results() {
    let a =
        route === "library"
          ? [...resources(), ...lessons()]
          : route === "saved"
            ? savedItems()
            : notes().sort((a, b) => b.date - a.date),
      idx = $("#typefilter")?.selectedIndex;
    a = a.filter(
      (x) =>
        (!filter || x.sid === filter) &&
        matches(x, $("#quick")?.value || "") &&
        (!idx || isLesson(x) === (idx === 1)),
    );
    return route === "notebook" && a.length
      ? '<div class="notecards">' +
          a
            .map(
              (x) =>
                '<div class="notecard">' +
                btn(
                  "open:" + x.id,
                  tag(x.sid) +
                    "<h3>" +
                    esc(x.title) +
                    "</h3><p>" +
                    esc(x.text || x.quote) +
                    "</p><small>" +
                    relative(x.date) +
                    "</small>",
                ) +
                bookmark(x) +
                "</div>",
            )
            .join("") +
          "</div>"
      : rows(a, route);
  }
  function refreshResults() {
    filter = $("#filter").value;
    $("#results").innerHTML = results();
    glyphs();
  }
  function openItem(id) {
    let x = get(id);
    if (!x) return;
    if (route === "read" && id === key) {
      closeModal();
      return;
    }
    if (isNote(x)) {
      S.recent[id] = now();
      save(false);
      editNote(id);
    } else go("read/" + id);
  }
  function refresh(keep = true) {
    let y = scrollY,
      values = $$(".reading").map((el) => el.value);
    render();
    if (values.length && $(".reading")) {
      $$(".reading").forEach((r, i) => (r.value = values[i]));
      updateLab();
    }
    if (keep) window.scrollTo(0, y);
  }
  function closeModal() {
    if (modal.open) modal.close();
    modal.innerHTML = "";
  }
  function dialog(title, body, cls = "") {
    modal.className = cls;
    modal.innerHTML =
      '<div class="modalhead"><h2>' +
      esc(title) +
      "</h2>" +
      ib("close", "x", "Close") +
      '</div><div class="modalbody">' +
      body +
      "</div>";
    glyphs();
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    let f = $("[autofocus]", modal);
    if (f) f.focus();
  }
  listen(document, "click", (e) => {
    let b = e.target.closest("[data-act]");
    if (!b) return;
    let [a, v, w] = b.dataset.act.split(":");
    if (b.closest("#side") && a !== "menu") {
      sideOpen = false;
      document.body.classList.remove("drawer");
    }
    switch (a) {
      case "go":
        go(v);
        break;
      case "open":
        openItem(v);
        break;
      case "close":
        closeModal();
        break;
      case "menu":
        if (matchMedia("(max-width: 900px)").matches) {
          sideOpen = !sideOpen;
          document.body.classList.toggle("drawer", sideOpen);
        } else {
          if (sessionFocus) sessionFocus = false;
          else S.prefs.collapsed = !S.prefs.collapsed;
          apply();
          save();
        }
        break;
      case "save":
        let exists = S.saved.includes(v);
        if (S.exampleSeed)
          S.exampleSeed.saved = S.exampleSeed.saved.filter((id) => id !== v);
        S.saved = exists ? S.saved.filter((i) => i !== v) : [v, ...S.saved];
        save();
        if (route === "saved") refreshResults();
        else {
          $$('[data-act="save:' + v + '"]').forEach((n) => {
            n.classList.toggle("marked", !exists);
            n.title = exists ? "Bookmark" : "Remove bookmark";
            n.setAttribute("aria-label", n.title);
          });
        }
        toast(exists ? "Bookmark removed" : "Bookmarked");
        break;
      default:
        if (!readerActions(a, v, w, b)) toolActions(a, v, w, b);
    }
  });
  listen(document, "input", (e) => {
    if (["filter", "typefilter", "quick"].includes(e.target.id))
      refreshResults();
  });
  listen(document, "keydown", (e) => {
    if (e.key === "Escape" && !modal.open) {
      sideOpen = false;
      sessionFocus = false;
      document.body.classList.remove("drawer");
      apply();
    }
    if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (!modal.open) searchDialog();
    }
  });
  listen(modal, "click", (e) => {
    if (e.target === modal) {
      let r = modal.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        closeModal();
    }
  });

  // Reader

  let readTimeout,
    revCard = null,
    revShow = false;
  const renderMath = (tex) =>
    katex.renderToString(tex, {
      displayMode: true,
      throwOnError: false,
      trust: false,
      strict: "ignore",
      maxExpand: 500,
      maxSize: 12,
    });
  function studyText(text, md = true) {
    let html = md
      ? DOMPurify.sanitize(marked.parse(text), {
          ALLOWED_TAGS: [
            "h1",
            "h2",
            "h3",
            "h4",
            "p",
            "strong",
            "em",
            "del",
            "table",
            "tr",
            "td",
            "th",
            "thead",
            "tbody",
            "a",
            "ol",
            "ul",
            "li",
            "br",
            "hr",
            "blockquote",
            "code",
            "pre",
            "sup",
            "sub",
          ],
          ALLOWED_ATTR: ["href", "title"],
        })
      : "<p>" + esc(text).replaceAll("\n", "<br>") + "</p>";
    let root = document.createElement("div");
    root.innerHTML = html;
    $$("a", root).forEach((a) => {
      if (!/^https?:\/\//i.test(a.getAttribute("href")))
        a.removeAttribute("href");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
      nodes = [];
    while (walker.nextNode())
      if (!walker.currentNode.parentElement.closest("pre,code,a"))
        nodes.push(walker.currentNode);
    for (let node of nodes) {
      if (!node.textContent.includes("[[") && !node.textContent.includes("$$"))
        continue;
      let chunks = node.textContent.split(
        /(\[\[.{1,100}?\]\]|\$\$[\s\S]{1,600}?\$\$)/g,
      );
      let result = document.createDocumentFragment();
      for (let part of chunks) {
        if (part.startsWith("[[") && part.endsWith("]]")) {
          let title = part.slice(2, -2),
            item = all().find(
              (l) => l.title.toLowerCase() === title.toLowerCase(),
            );
          if (item) {
            let a = document.createElement("button");
            a.dataset.act = "open:" + item.id;
            a.className = "inline-link";
            a.textContent = title;
            result.append(a);
            continue;
          }
        }
        if (part.startsWith("$$") && part.endsWith("$$")) {
          let math = document.createElement("span");
          math.innerHTML = renderMath(part.slice(2, -2));
          result.append(math);
          continue;
        }
        result.append(part);
      }
      node.replaceWith(result);
    }
    return root.innerHTML;
  }
  function reader(x) {
    let l = isLesson(x),
      s = sub(x.sid),
      done = S.done.includes(x.id),
      n = s.lessons.findIndex((v) => v.id === x.id),
      next = l ? s.lessons[n + 1] : null;
    let body = l
      ? x.sections
          .map(
            (a, i) =>
              '<section id="part' +
              i +
              '"><h2>' +
              esc(a.heading) +
              "</h2><p>" +
              esc(a.body) +
              "</p>" +
              (a.formula
                ? '<div class="formula">' + renderMath(a.formula) + "</div>"
                : "") +
              "<p>" +
              esc(a.detail) +
              "</p>" +
              (x.id === "gnn" && i === 0 ? experiment() : "") +
              "</section>",
          )
          .join("")
      : resourceContent(x);
    let menu =
      btn(
        "newnote:" + s.id + ":" + x.id,
        icon("pen-line", 17) + "Note",
        "secondary",
      ) +
      bookmark(x) +
      (l ? "" : ib("editresource:" + x.id, "ellipsis", "Manage resource"));
    return (
      '<div id="readprogress"></div><div class="readerwrap"><div class="article"><div class="readtools row"><span class="cap">' +
      (l ? "Lesson " + (n + 1) + " of " + s.lessons.length : esc(x.kind)) +
      "</span>" +
      menu +
      "</div><h1>" +
      esc(x.title) +
      "</h1>" +
      (x.summary ? '<p class="intro">' + esc(x.summary) + "</p>" : "") +
      '<div class="mobiletools">' +
      btn("outline", icon("list", 16) + "Contents", "quiet") +
      btn("mynotes", icon("notebook", 16) + "Study notes", "quiet") +
      btn("card:" + key, icon("layers-3", 16) + "Card", "quiet") +
      "</div>" +
      '<div id="reading">' +
      body +
      "</div>" +
      (l ? '<div id="check">' + quiz(x) + "</div>" : "") +
      '<div class="row finish">' +
      btn(
        "complete:" + key,
        icon(done ? "check-circle-2" : "circle") +
          (done ? "Completed" : "Mark complete"),
        done ? "secondary" : "primary",
      ) +
      (next
        ? btn("open:" + next.id, "Next lesson", "secondary")
        : btn("go:course/" + s.id, "Back to subject", "secondary")) +
      "</div>" +
      (x.related?.length
        ? '<h2>Related lessons</h2><div class="links">' +
          x.related
            .map((id) =>
              btn(
                "open:" + id,
                icon("book-open", 16) + esc(get(id).title),
                "secondary",
              ),
            )
            .join("") +
          "</div>"
        : "") +
      "</div>" +
      '<aside class="rail"><div class="railinner">' +
      outline(x) +
      "<hr>" +
      studyNotes(x) +
      '</div></aside></div><div id="selbar" hidden>' +
      btn("highlight", icon("highlighter", 16) + "Highlight") +
      btn("annotate", icon("pen-line", 16) + "Note") +
      btn("makecard", icon("layers-3", 16) + "Card") +
      "</div>"
    );
  }
  function outline(x) {
    return isLesson(x)
      ? '<h3 class="cap">On this page</h3><div class="contents">' +
          x.sections
            .map((s, i) => btn("jump:part" + i, esc(s.heading), "jump"))
            .join("") +
          btn("jump:check", "Check understanding", "jump") +
          "</div>"
      : '<h3 class="cap">In this subject</h3><div class="contents">' +
          [...lessons(), ...resources()]
            .filter((v) => v.sid === x.sid && v.id !== x.id)
            .slice(0, 5)
            .map((v) => btn("open:" + v.id, esc(v.title), "jump"))
            .join("") +
          btn("import:" + x.sid, icon("plus", 16) + "Add material", "quiet") +
          "</div>";
  }
  function linkedSources(x) {
    let token = "[[" + x.title.toLowerCase() + "]]";
    const links = [...resources(), ...notes()].filter(
      (r) =>
        r.id !== x.id &&
        (r.lesson === x.id ||
          x.lesson === r.id ||
          (r.text || "").toLowerCase().includes(token)),
    );
    let linked = get(x.lesson);
    if (linked) links.unshift(linked);
    return (
      '<hr><h3 class="cap">Linked material</h3><div class="contents">' +
      links
        .map((y) =>
          btn("open:" + y.id, icon(itemIcon(y), 15) + esc(y.title), "jump"),
        )
        .join("") +
      (isLesson(x)
        ? btn(
            "import:" + x.sid + ":" + x.id,
            icon("plus", 15) + "Link a resource",
            "quiet",
          )
        : "") +
      "</div>"
    );
  }
  function studyNotes(x) {
    let n = S.notes.filter((a) => a.ref === x.id),
      m = S.marks.filter((a) => a.ref === x.id);
    return (
      '<div class="sectiontitle"><h3 class="cap">Study notes</h3>' +
      ib("newnote:" + x.sid + ":" + x.id, "plus", "Add note") +
      "</div>" +
      n
        .map((v) =>
          btn(
            "open:" + v.id,
            "<strong>" +
              esc(v.title) +
              "</strong><span>" +
              esc(v.quote || v.text) +
              "</span>",
            "sidenote",
          ),
        )
        .join("") +
      m
        .map(
          (v) =>
            '<div class="sidenote savedquote">' +
            btn("findmark:" + v.id, esc(v.text)) +
            ib("unmark:" + v.id, "x", "Remove highlight") +
            "</div>",
        )
        .join("") +
      (x.type !== "PDF" && x.type !== "Link"
        ? '<p class="small">Select a passage to highlight it, write a note or make a review card.</p>'
        : "") +
      btn(
        "card:" + x.id,
        icon("layers-3", 16) + "New review card",
        "secondary addcard",
      ) +
      linkedSources(x)
    );
  }
  function resourceContent(x) {
    if (x.type === "PDF") {
      if (readerURL) URL.revokeObjectURL(readerURL);
      let binary = atob(x.data.split(",")[1]);
      readerURL = URL.createObjectURL(
        new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))], {
          type: "application/pdf",
        }),
      );
      return (
        '<div class="pdf"><a class="secondary" href="' +
        readerURL +
        '" target="_blank" rel="noopener">Open PDF in a new tab</a><iframe src="' +
        readerURL +
        '" title="PDF viewer"></iframe></div>'
      );
    }
    return (
      (x.url
        ? '<a class="secondary ext" target="_blank" rel="noopener noreferrer" href="' +
          esc(x.url) +
          '">' +
          icon("external-link") +
          "Open original source</a>"
        : "") +
      '<div class="md">' +
      studyText(x.text || "", x.type !== "Text") +
      "</div>"
    );
  }
  function quiz(x) {
    let v = S.checks[x.id],
      tried = Number.isInteger(v),
      pass = v === x.answer;
    return (
      '<div class="cap">Check understanding</div><h3>' +
      esc(x.question) +
      "</h3>" +
      x.options
        .map((a, i) =>
          btn(
            "answer:" + i,
            icon(
              tried && i === v
                ? pass
                  ? "check-circle-2"
                  : "x-circle"
                : "circle",
              18,
            ) + esc(a),
            "option " + (v === i ? (pass ? "good" : "bad") : ""),
          ),
        )
        .join("") +
      (tried
        ? '<p role="status"><b>' +
          (pass ? "Correct. " : "Try again. ") +
          "</b>" +
          esc(x.why) +
          "</p>"
        : "") +
      '<div class="row">' +
      (tried ? btn("retry", "Reset", "quiet") : "") +
      btn("quizcard", icon("layers-3", 16) + "Save as review card", "quiet") +
      "</div>"
    );
  }
  function experiment() {
    let pts = [
      [140, 42],
      [230, 98],
      [196, 193],
      [84, 193],
      [50, 98],
    ];
    return (
      '<div class="lab"><div class="cap">Interactive example</div><h3>What reaches station A?</h3><div class="labbody"><svg role="img" aria-label="Five stations on a ring. A receives messages from B and E." viewBox="0 0 280 232"><path d="M230 98L196 193H84L50 98" fill="none" stroke="var(--muted)" stroke-width="1.6"/><path d="M50 98L140 42L230 98" fill="none" stroke="var(--readaccent)" stroke-width="3"/>' +
      pts
        .map(
          ([x, y], i) =>
            '<g transform="translate(' +
            x +
            " " +
            y +
            ')"><circle r="24" stroke="' +
            ([2, 3].includes(i) ? "var(--muted)" : "var(--readaccent)") +
            '" stroke-width="1.6" fill="' +
            (i ? "var(--panel)" : "var(--accent)") +
            '"/><text text-anchor="middle" y="5" fill="' +
            (i ? "var(--text)" : "#15191f") +
            '" font-size="15" font-weight="600" id="node' +
            i +
            '">' +
            ["A", "B · 6", "C", "D", "E · 5"][i] +
            "</text></g>",
        )
        .join("") +
      '</svg><div class="labcontrols">' +
      ["B", "E"]
        .map(
          (name, i) =>
            "<label>Station " +
            name +
            ' <strong id="value' +
            i +
            '">' +
            (6 - i) +
            '</strong><input class="reading" type="range" min="0" max="12" value="' +
            (6 - i) +
            '" aria-label="Station ' +
            name +
            '"></label>',
        )
        .join("") +
      '<output id="mean">m(A) = (6 + 5) / 2 = 5.5</output>' +
      btn("resetlab", "Reset example", "quiet") +
      "</div></div></div>"
    );
  }
  function updateLab() {
    let [b, e] = $$(".reading").map((el) => +el.value);
    $("#value0").textContent = b;
    $("#value1").textContent = e;
    $("#node1").textContent = "B · " + b;
    $("#node4").textContent = "E · " + e;
    $("#mean").textContent =
      "m(A) = (" + b + " + " + e + ") / 2 = " + (b + e) / 2;
  }
  function readerEvents(x) {
    $$(".reading").forEach((r) => (r.oninput = updateLab));
    let area = $("#reading");
    area.addEventListener("pointerup", () => setTimeout(selectionUI, 15));
    area.addEventListener("keyup", selectionUI);
    paintMarks();
    updateProgress();
  }
  let selectionInfo;
  function selectionUI() {
    let s = getSelection(),
      box = $("#selbar"),
      el = $("#reading");
    if (!box || !s.rangeCount) return;
    let r = s.getRangeAt(0),
      q = s.toString().trim();
    if (
      !q ||
      !el.contains(r.commonAncestorContainer) ||
      r.startContainer.parentElement.closest(".katex,.lab") ||
      r.endContainer.parentElement.closest(".katex,.lab")
    ) {
      box.hidden = true;
      return;
    }
    let start = document.createRange();
    start.selectNodeContents(el);
    start.setEnd(r.startContainer, r.startOffset);
    selectionInfo = {
      ref: key,
      text: q,
      offset: start.toString().length,
      length: r.toString().length,
    };
    let rect = r.getBoundingClientRect();
    box.hidden = false;
    box.style.left =
      Math.min(innerWidth - box.offsetWidth - 8, Math.max(8, rect.left)) + "px";
    box.style.top =
      Math.min(innerHeight - 55, Math.max(75, rect.top - 56)) + "px";
  }
  listen(document, "pointerdown", (e) => {
    let box = $("#selbar");
    if (box && !box.contains(e.target)) box.hidden = true;
  });
  listen(document, "selectionchange", () => {
    if (route === "read" && getSelection()?.toString())
      setTimeout(selectionUI, 40);
  });
  function markRange(m) {
    let el = $("#reading"),
      w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
      r = document.createRange(),
      p = 0,
      started = false;
    while (w.nextNode()) {
      let node = w.currentNode,
        t = p + node.length;
      if (!started && m.offset < t) {
        r.setStart(node, Math.max(0, m.offset - p));
        started = true;
      }
      if (started && m.offset + m.length <= t) {
        r.setEnd(node, m.offset + m.length - p);
        return r.toString().trim() === m.text ? r : null;
      }
      p = t;
    }
  }
  function paintMarks() {
    if (globalThis.Highlight && CSS.highlights) {
      let a = S.marks
        .filter((m) => m.ref === key)
        .map(markRange)
        .filter(Boolean);
      CSS.highlights.set("passage", new Highlight(...a));
    }
  }
  function moveTo(id) {
    closeModal();
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function updateProgress() {
    if (!$("#readprogress")) return;
    let frac =
      scrollY /
      Math.max(1, document.documentElement.scrollHeight - innerHeight);
    $("#readprogress").style.width = Math.min(100, 100 * frac) + "%";
    let marks = $$(".contents .jump");
    if (marks.length) {
      let i = 0;
      $$("#reading section,#check").forEach((el, n) => {
        if (el.getBoundingClientRect().top < 170) i = n;
      });
      marks.forEach((el, n) => el.classList.toggle("current", i === n));
    }
  }

  listen(
    window,
    "scroll",
    () => {
      if (route === "read" && $("#reading")) {
        updateProgress();
        if ((S.scroll[key] || 0) === scrollY) return;
        S.scroll[key] = scrollY;
        clearTimeout(readTimeout);
        readTimeout = setTimeout(() => {
          readTimeout = 0;
          save(false);
        }, 650);
      }
    },
    { passive: true },
  );
  listen(window, "pagehide", () => {
    if (S && readTimeout) {
      clearTimeout(readTimeout);
      save(false);
    }
  });
  function readerActions(a, v, w, b) {
    let x = route === "read" ? get(key) : null;
    switch (a) {
      case "focus": {
        let node = $$("#reading section,#check").find(
            (el) => el.getBoundingClientRect().bottom > 100,
          ),
          y = node?.getBoundingClientRect().top;
        sessionFocus = !sessionFocus;
        apply();
        if (node && scrollY > 40)
          scrollBy(0, node.getBoundingClientRect().top - y);
        break;
      }
      case "outline":
        dialog("Contents", outline(x));
        break;
      case "mynotes":
        dialog("Study notes", studyNotes(x));
        break;
      case "jump":
        moveTo(v);
        break;
      case "complete":
        let done = S.done.includes(v);
        if (S.exampleSeed)
          S.exampleSeed.done = S.exampleSeed.done.filter((id) => id !== v);
        S.done = done ? S.done.filter((i) => i !== v) : S.done.concat(v);
        S.scroll[v] = 0;
        save();
        refresh();
        toast(done ? "Marked as in progress" : "Completed");
        break;
      case "answer":
      case "retry":
        if (a === "answer") S.checks[key] = Number(v);
        else delete S.checks[key];
        save();
        $("#check").innerHTML = quiz(x);
        glyphs();
        if (a === "answer")
          $("#check .option:nth-of-type(" + (Number(v) + 1) + ")")?.focus({
            preventScroll: true,
          });
        break;
      case "resetlab":
        $$(".reading").forEach((r, i) => (r.value = 6 - i));
        updateLab();
        break;
      case "highlight":
      case "annotate":
      case "makecard":
        if (!selectionInfo) return true;
        $("#selbar").hidden = true;
        getSelection().removeAllRanges();
        if (a === "makecard") cardDialog(x.id, "", selectionInfo.text);
        else if (a === "annotate")
          editNote(null, x.sid, key, selectionInfo.text);
        else {
          S.marks.push({ ...selectionInfo, id: uid() });
          save();
          refresh();
          toast("Highlight saved");
        }
        break;
      case "findmark":
        closeModal();
        let m = markRange(S.marks.find((i) => i.id === v));
        if (m)
          window.scrollBy({
            top: m.getBoundingClientRect().top - 150,
            behavior: "smooth",
          });
        else toast("The source has changed");
        break;
      case "unmark":
        S.marks = S.marks.filter((i) => i.id !== v);
        save();
        closeModal();
        refresh();
        break;
      case "card":
        cardDialog(v);
        break;
      case "quizcard":
        cardDialog(key, x.question, x.options[x.answer] + ". " + x.why);
        break;
      case "reveal":
        revShow = true;
        refresh();
        break;
      case "grade":
        let c = S.cards.find((t) => t.id === revCard);
        if (!c) return true;
        c.days =
          v === "again"
            ? 0
            : v === "good"
              ? Math.max(1, c.days * 2)
              : Math.max(4, c.days * 3);
        c.due = now() + (c.days ? c.days * 86400000 : 60000);
        revCard = null;
        revShow = false;
        save();
        refresh();
        break;
      case "reviewnow":
        revCard = v;
        revShow = false;
        refresh();
        break;
      case "deletecard":
        confirmAction(
          "Remove review card?",
          "This will remove the card and its review schedule.",
          () => {
            S.cards = S.cards.filter((i) => i.id !== v);
            revCard = null;
            revShow = false;
            save();
            refresh();
          },
        );
        break;
      default:
        return false;
    }
    return true;
  }
  function cardDialog(ref, front = "", back = "") {
    dialog(
      "New review card",
      '<form id="reviewForm"><label>Question<textarea name="front" autofocus required rows="3">' +
        esc(front) +
        '</textarea></label><label>Answer<textarea name="back" required rows="5">' +
        esc(back) +
        "</textarea></label>" +
        (ref
          ? '<p class="small">Linked to ' + esc(get(ref)?.title) + "</p>"
          : "") +
        '<div class="row end"><button class="primary">Save card</button></div></form>',
    );
    $("#reviewForm").onsubmit = (e) => {
      e.preventDefault();
      let { front, back } = Object.fromEntries(new FormData(e.target));
      if (!front.trim() || !back.trim()) return;
      S.cards.unshift({ id: uid(), ref, front, back, due: 0, days: 0 });
      revCard = null;
      revShow = false;
      save();
      closeModal();
      refresh();
      toast("Added to Review");
    };
  }
  function reviewPage() {
    let q = due(),
      c = S.cards.find((x) => x.id === revCard) || q[0];
    if (c) revCard = c.id;
    let ref = c && get(c.ref);
    return (
      '<div class="wrap page review">' +
      pageTitle(
        "Review",
        q.length +
          " due now · " +
          S.cards.length +
          (S.cards.length === 1 ? " card" : " cards") +
          " in your collection",
        btn("card", icon("plus") + "New card", "primary"),
      ) +
      (c
        ? '<section class="flash">' +
          (ref
            ? btn(
                "open:" + ref,
                icon(itemIcon(ref), 16) + esc(ref.title),
                "quiet",
              )
            : '<div class="cap">Recall</div>') +
          "<h2>" +
          esc(c.front) +
          "</h2>" +
          (revShow
            ? "<p>" +
              esc(c.back) +
              '</p><div class="row">' +
              btn("grade:again", "Again · 1 min", "secondary") +
              btn(
                "grade:good",
                "Good · " + Math.max(1, c.days * 2) + "d",
                "primary",
              ) +
              btn(
                "grade:easy",
                "Easy · " + Math.max(4, c.days * 3) + "d",
                "secondary",
              ) +
              "</div>"
            : btn("reveal", "Show answer", "primary")) +
          "</section>"
        : blank(
            "All caught up",
            "Add a new card or choose one below for extra practice.",
          )) +
      "<h2>All cards</h2>" +
      S.cards
        .map(
          (t) =>
            '<div class="item">' +
            btn("reviewnow:" + t.id, esc(t.front), "question") +
            "<small>" +
            (t.due <= now()
              ? "Due now"
              : new Date(t.due).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })) +
            "</small>" +
            ib("deletecard:" + t.id, "trash-2", "Delete card") +
            "</div>",
        )
        .join("") +
      "</div>"
    );
  }

  // Tools

  const actions = (label, extra = "") =>
    '<div class="row end">' +
    extra +
    '<button type="submit" class="primary">' +
    label +
    "</button></div>";
  const download = (name, value, type = "text/plain") => {
    let link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([value], { type }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };
  const fileData = (file) =>
    new Promise((ok, no) => {
      let reader = new FileReader();
      reader.onload = () => ok(reader.result);
      reader.onerror = no;
      reader.readAsDataURL(file);
    });
  function confirmAction(title, text, fn) {
    dialog(
      title,
      "<p>" +
        esc(text) +
        '</p><div class="row end">' +
        btn("close", "Cancel", "secondary") +
        '<button id="ok" class="danger">Confirm</button></div>',
    );
    $("#ok").onclick = () => {
      closeModal();
      fn();
    };
  }
  function dropItem(id) {
    S.saved = S.saved.filter((i) => i !== id);
    S.done = S.done.filter((i) => i !== id);
    delete S.recent[id];
    delete S.scroll[id];
    S.resources = S.resources.filter((i) => i.id !== id);
    S.notes = S.notes.filter((i) => i.id !== id);
    S.marks = S.marks.filter((i) => i.ref !== id);
    [...S.notes, ...S.cards].forEach((e) => {
      if (e.ref === id) e.ref = null;
    });
    if (S.active === id) S.active = "gnn";
  }
  function toolActions(a, v, w, b) {
    switch (a) {
      case "search":
        searchDialog();
        break;
      case "addsubject":
        subjectDialog();
        break;
      case "subjectedit":
        subjectDialog(v);
        break;
      case "newnote":
        editNote(null, v || "ml", w || "");
        break;
      case "delnote":
        confirmAction(
          "Delete note?",
          "This note will be permanently removed.",
          () => {
            dropItem(v);
            save();
            refresh();
          },
        );
        break;
      case "exportnote": {
        let n = get(v);
        download(
          n.title + ".md",
          "# " +
            n.title +
            "\n\n" +
            (n.quote ? "> " + n.quote + "\n\n" : "") +
            n.text,
        );
        break;
      }
      case "import":
        importDialog(
          v ||
            filter ||
            (route === "read" ? get(key).sid : route === "course" ? key : "ml"),
          null,
          w || (route === "read" && isLesson(get(key)) ? key : ""),
        );
        break;
      case "editresource":
        importDialog(get(v).sid, get(v));
        break;
      case "delresource":
        confirmAction(
          "Remove resource?",
          "Its highlights will be removed. Notes and review cards will remain.",
          () => {
            dropItem(v);
            save();
            go("library");
          },
        );
        break;
      case "appearance":
        appearance();
        break;
      case "settings":
        settings();
        break;
      case "ambient":
        ambientDialog();
        break;
      case "timer":
        timerDialog();
        break;
      case "backup":
        download(
          "Study-OS-" + new Date().toISOString().slice(0, 10) + ".json",
          JSON.stringify({ version: 1, workspace: S }),
          "application/json",
        );
        break;
      case "clean":
        confirmAction(
          "Clear example activity?",
          "This removes the starting notes, bookmarks, progress, example activity and practice cards. Your imported material, custom notes and new cards will stay.",
          () => {
            for (let id of ["n1", "n2"]) if (!get(id)?.edited) dropItem(id);
            // Never identify example cards by the learner's question text.
            S.cards = S.cards.filter((x) => !x.example);
            if (S.exampleSeed) {
              const { saved, done, recent } = S.exampleSeed;
              S.saved = S.saved.filter((id) => !saved.includes(id));
              S.done = S.done.filter((id) => !done.includes(id));
              for (const [id, time] of Object.entries(recent)) {
                if (S.recent[id] === time) delete S.recent[id];
              }
              delete S.exampleSeed;
            }
            S.demo = false;
            revCard = null;
            revShow = false;
            save();
            refresh();
          },
        );
        break;
    }
  }
  function searchDialog() {
    dialog(
      "Search Study OS",
      '<div class="inputwrap">' +
        icon("search") +
        '<input id="search" autofocus type="search" aria-label="Search all material" placeholder="Search subjects, lessons, notes and resources"></div><div id="hits"></div>',
      "wide",
    );
    let input = $("#search");
    function show() {
      let q = input.value.trim(),
        ss = q
          ? subjects().filter((s) =>
              s.title.toLowerCase().includes(q.toLowerCase()),
            )
          : [],
        found = q
          ? all()
              .filter((x) => matches(x, q))
              .sort(
                (a, b) =>
                  Number(b.title.toLowerCase().includes(q.toLowerCase())) -
                  Number(a.title.toLowerCase().includes(q.toLowerCase())),
              )
          : recentItems();
      $("#hits").innerHTML =
        (!q ? '<div class="cap">Recently opened</div>' : "") +
        ss
          .map((s) =>
            btn(
              "go:course/" + s.id,
              icon(palette(s.id)[0]) + esc(s.title) + "<span>Subject</span>",
              "searchresult",
            ),
          )
          .join("") +
        found
          .map((x) =>
            btn(
              "open:" + x.id,
              icon(itemIcon(x)) +
                esc(x.title) +
                "<span>" +
                esc(x.kind) +
                "</span>",
              "searchresult",
            ),
          )
          .join("") +
        (!found.length && !ss.length ? "<p>No results found.</p>" : "");
      glyphs();
    }
    input.oninput = show;
    input.onkeydown = (e) => {
      if (e.key === "Enter") $("#hits button")?.click();
    };
    show();
  }
  function subjectDialog(id) {
    let c = sub(id),
      chosen = c?.cover || id || "math";
    dialog(
      c ? "Edit subject" : "New subject",
      '<form id="subjectForm"><label>Subject name<input name="title" maxlength="65" autofocus required placeholder="e.g. Bayesian inference" value="' +
        esc(c?.title) +
        '"></label><span class="label">Cover</span><div class="covers">' +
        Object.keys(lights)
          .map(
            (cid, i) =>
              '<label><input type="radio" name="cover" aria-label="' +
              ["Network", "Torus", "Cubes", "Waves", "Orbit"][i] +
              '" value="' +
              cid +
              '" ' +
              (cid === chosen ? "checked" : "") +
              '><img alt="" src="assets/' +
              cid +
              '.svg"></label>',
          )
          .join("") +
        "</div>" +
        actions(
          c ? "Save subject" : "Create subject",
          c && S.extra.includes(c)
            ? '<button id="removeSubject" type="button" class="danger left">Delete</button>'
            : "",
        ) +
        "</form>",
    );
    $("#subjectForm").onsubmit = (e) => {
      e.preventDefault();
      let { title, cover } = Object.fromEntries(new FormData(e.target));
      title = title.trim();
      if (!title) return;
      if (c) {
        Object.assign(c, { title, cover });
        (S.subjectEdits ??= {})[id] = { title, cover };
      } else {
        id = uid();
        S.extra.unshift({ id, title, cover, lessons: [] });
      }
      save();
      closeModal();
      go("course/" + id);
    };
    if ($("#removeSubject"))
      $("#removeSubject").onclick = () =>
        confirmAction(
          "Delete subject?",
          "Its notes and resources will move to " + sub("ml").title + ".",
          () => {
            for (let a of [...S.resources, ...S.notes])
              if (a.sid === id) a.sid = "ml";
            S.extra = S.extra.filter((s) => s.id !== id);
            save();
            go("subjects");
          },
        );
  }
  function editNote(id, sid, ref, quote) {
    let note = id ? S.notes.find((n) => n.id === id) : null;
    let n = note || { title: "", text: "", sid, ref, quote };
    let origin = get(n.ref);
    dialog(
      note ? "Study note" : "New note",
      '<form id="noteForm"><input aria-label="Note title" name="title" maxlength="130" placeholder="Note title" value="' +
        esc(n.title) +
        '" autofocus required>' +
        (origin
          ? '<div class="noteorigin">' +
            btn(
              "open:" + origin.id,
              icon("book-open", 16) + esc(origin.title),
              "quiet",
            ) +
            "</div>"
          : "<label>Subject" + selectSubject(n.sid) + "</label>") +
        (n.quote ? "<blockquote>" + esc(n.quote) + "</blockquote>" : "") +
        '<div class="row noteopts"><button type="button" id="editMode" class="quiet active">Write</button><button type="button" id="previewMode" class="quiet">Preview</button></div><textarea aria-label="Note text" name="text" rows="9" placeholder="Explain the idea in your own words…">' +
        esc(n.text) +
        '</textarea><div class="md" id="preview" hidden></div><p class="small">Use Markdown, [[lesson titles]] and $$LaTeX$$.</p>' +
        actions(
          "Save note",
          id
            ? '<div class="row left">' +
                ib("delnote:" + id, "trash-2", "Delete note") +
                ib("exportnote:" + id, "download", "Export saved Markdown") +
                ib("card:" + id, "layers-3", "Make a review card") +
                "</div>"
            : "",
        ) +
        "</form>",
      "wide",
    );
    let form = $("#noteForm"),
      text = form.elements.text,
      preview = $("#preview");
    function switchMode(on) {
      preview.hidden = !on;
      text.hidden = on;
      text.style.display = on ? "none" : "block";
      $("#previewMode").classList.toggle("active", on);
      $("#editMode").classList.toggle("active", !on);
      if (on) preview.innerHTML = studyText(text.value);
    }
    $("#editMode").onclick = () => switchMode(false);
    $("#previewMode").onclick = () => switchMode(true);
    form.onsubmit = (e) => {
      e.preventDefault();
      let data = Object.fromEntries(new FormData(form));
      data.title = data.title.trim() || "Untitled note";
      if (!note) {
        id = uid();
        S.notes.unshift(n);
      }
      Object.assign(n, data, { id, date: now(), edited: true });
      S.recent[id] = n.date;
      save();
      closeModal();
      refresh();
      toast("Note saved");
    };
  }
  function importDialog(sid, res, lessonId = "") {
    let type = res
      ? res.type === "Link"
        ? "link"
        : res.type === "PDF"
          ? "pdf"
          : "text"
      : "file";
    dialog(
      res ? "Manage resource" : "Import resource",
      '<form id="importForm">' +
        (!res
          ? '<div class="segments">' +
            [
              ["file", "Upload file"],
              ["text", "Paste text"],
              ["link", "Web link"],
            ]
              .map(
                ([id, label]) =>
                  '<button type="button" data-kind="' +
                  id +
                  '">' +
                  label +
                  "</button>",
              )
              .join("") +
            "</div>"
          : "") +
        '<div id="inputarea"></div><label>Title<input name="title" maxlength="150" required placeholder="Resource title" value="' +
        esc(res?.title) +
        '"></label><label>Subject' +
        selectSubject(sid) +
        '</label><label>Linked lesson (optional)<select name="lesson"><option value="">None</option>' +
        lessons()
          .map(
            (l) =>
              '<option value="' +
              l.id +
              '" ' +
              ((lessonId || res?.lesson) === l.id ? "selected" : "") +
              ">" +
              esc(l.title) +
              "</option>",
          )
          .join("") +
        '</select></label><p class="small" id="err" role="alert">Stored locally in this browser.</p>' +
        actions(
          res ? "Save changes" : "Add to library",
          res ? btn("delresource:" + res.id, "Remove", "danger left") : "",
        ) +
        "</form>",
    );
    let f = $("#importForm"),
      title = f.elements.title;
    function area() {
      $$("[data-kind]", modal).forEach((b) =>
        b.classList.toggle("active", b.dataset.kind === type),
      );
      $("#inputarea").innerHTML =
        type === "file"
          ? '<label>PDF, Markdown or plain text · up to 20 MB<input name="upload" type="file" accept=".md,.markdown,.pdf,.txt" required></label>'
          : type === "pdf"
            ? "<p>PDF document</p>"
            : (type === "link"
                ? '<label>Web address<input name="url" type="url" placeholder="https://…" required value="' +
                  esc(res?.url) +
                  '"></label>'
                : "") +
              "<label>" +
              (type === "link"
                ? "Reading excerpt (optional)"
                : "Text or Markdown") +
              '<textarea name="text" ' +
              (type === "text" ? "required" : "") +
              ' rows="6" placeholder="' +
              (type === "link"
                ? "Save a passage here or open the original link."
                : "Paste your reading material…") +
              '">' +
              esc(res?.text) +
              "</textarea></label>";
      if (type === "file")
        f.elements.upload.onchange = () => {
          let file = f.elements.upload.files[0];
          if (file) title.value = file.name.replace(/\.[^.]+$/, "");
        };
      if (type === "link")
        f.elements.url.onchange = () => {
          try {
            if (!title.value)
              title.value = new URL(f.elements.url.value).hostname;
          } catch {}
        };
    }
    $$("[data-kind]", modal).forEach(
      (b) =>
        (b.onclick = () => {
          type = b.dataset.kind;
          area();
        }),
    );
    area();
    f.onsubmit = async (e) => {
      e.preventDefault();
      let data = new FormData(f),
        id = res?.id || uid(),
        item = {
          id,
          title: title.value.trim() || "Untitled resource",
          sid: data.get("sid"),
          lesson: data.get("lesson"),
          date: now(),
          type: res?.type || "Markdown",
        };
      try {
        if (type === "file") {
          const file = data.get("upload");
          if (
            !file.size ||
            file.size > 20 * 1024 * 1024 ||
            !/\.(md|markdown|txt|pdf)$/i.test(file.name)
          )
            throw Error(
              "Choose a nonempty PDF, Markdown or TXT file up to 20 MB.",
            );
          if (/\.pdf$/i.test(file.name)) {
            if (!(await file.slice(0, 5).text()).startsWith("%PDF-"))
              throw Error("This file does not appear to be a PDF.");
            item.type = "PDF";
            item.data = await fileData(file);
          } else {
            item.type = /\.txt$/i.test(file.name) ? "Text" : "Markdown";
            item.text = await file.text();
          }
        } else if (type === "link") {
          let url = new URL(data.get("url"));
          if (!["https:", "http:"].includes(url.protocol))
            throw Error("Use an HTTP or HTTPS address.");
          item.url = url.href;
          item.type = "Link";
          item.text = data.get("text");
        } else if (type === "text") item.text = data.get("text");
        if (res) {
          Object.assign(
            S.resources.find((x) => x.id === res.id),
            item,
          );
          S.notes.forEach((n) => {
            if (n.ref === id) n.sid = item.sid;
          });
        } else S.resources.unshift(item);
        save();
        closeModal();
        go("read/" + id);
        toast(res ? "Resource updated" : "Added to library");
      } catch (err) {
        $("#err").textContent = err.message;
      }
    };
  }
  const presets = ["#efcc93", "#95c6f7", "#96d5bd", "#c9b1f5", "#efa5ae"];
  function appearance() {
    let p = S.prefs;
    const opts = (obj, k) =>
      '<select aria-label="' +
      { theme: "Theme", grid: "Subject layout", font: "Reader font" }[k] +
      '" data-pref="' +
      k +
      '">' +
      Object.entries(obj)
        .map(
          ([i, n]) =>
            '<option value="' +
            i +
            '" ' +
            (String(p[k]) === i ? "selected" : "") +
            ">" +
            n +
            "</option>",
        )
        .join("") +
      "</select>";
    const slider = (name, k, min, max, step) =>
      "<label>" +
      name +
      ' <output id="val-' +
      k +
      '">' +
      p[k] +
      '</output><input type="range" data-pref="' +
      k +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      p[k] +
      '"></label>';
    const styleControl =
      '<div class="desk-choice"><div class="label" id="desk-label">Study desk</div>' +
      '<div class="segments" role="group" aria-labelledby="desk-label">' +
      [
        ["minimal", "Minimal", "layout-grid"],
        ["illustrated", "Illustrated", "image"],
      ]
        .map(
          ([k, name, symbol]) =>
            '<button type="button" data-desk="' +
            k +
            '" aria-pressed="' +
            (p.deskStyle === k) +
            '">' +
            icon(symbol, 17) +
            name +
            "</button>",
        )
        .join("") +
      "</div></div>";
    const backgroundLabel = () =>
      p.deskStyle === "illustrated"
        ? "Desk and focus background"
        : "Focus background";
    dialog(
      "Appearance",
      '<div id="appearance">' +
        styleControl +
        '<div class="row between"><span>Theme</span>' +
        opts(themes, "theme") +
        '</div><div class="row between"><span>Accent</span><div class="row swatches">' +
        presets
          .map(
            (c, i) =>
              '<button type="button" aria-label="' +
              ["Gold", "Blue", "Mint", "Lavender", "Rose"][i] +
              '" data-color="' +
              c +
              '" style="background:' +
              c +
              '">' +
              (p.accent === c ? icon("check", 16) : "") +
              "</button>",
          )
          .join("") +
        '</div></div><span class="label" id="background-label">' +
        backgroundLabel() +
        '</span><div class="scenes">' +
        [
          ["sanctuary", "Alpine lake"],
          ["library", "Library"],
          ["plain", "Plain"],
          ...(p.image ? [["custom", "My image"]] : []),
        ]
          .map(
            ([k, t]) =>
              '<button type="button" class="' +
              (p.scene === k ? "active" : "") +
              '" data-scene="' +
              k +
              '">' +
              (k === "plain"
                ? ""
                : '<img alt="" src="' +
                  (k === "custom" ? p.image : "assets/" + k + ".webp") +
                  '">') +
              "<span>" +
              t +
              "</span></button>",
          )
          .join("") +
        '</div><label class="upload">' +
        icon("image-plus", 16) +
        'Use your own image<input type="file" accept="image/webp,image/png,image/jpeg" id="wallpaper"></label><div class="row between"><span>Subject layout</span>' +
        opts({ true: "Grid", false: "Compact" }, "grid") +
        '</div><hr><div class="row between"><span>Reader font</span>' +
        opts(
          Object.fromEntries(Object.keys(fontMap).map((k) => [k, k])),
          "font",
        ) +
        '</div><div class="typepreview">Every matrix tells a story about space.</div>' +
        slider("Text size", "size", 16, 26, 1) +
        slider("Line spacing", "spacing", 1.4, 2.2, 0.05) +
        slider("Reading width", "width", 520, 920, 20) +
        '<div class="row end"><button class="quiet left" id="resetPrefs">Reset appearance</button>' +
        btn("close", "Done", "primary") +
        "</div></div>",
    );
    const change = (k, v) => {
      p[k] = v;
      if (
        k === "grid" ||
        (route === "desk" && (k === "deskStyle" || k === "scene"))
      )
        refresh();
      else apply();
      save();
    };
    $$("[data-desk]", modal).forEach(
      (el) =>
        (el.onclick = () => {
          change("deskStyle", el.dataset.desk);
          $$("[data-desk]", modal).forEach((b) =>
            b.setAttribute("aria-pressed", String(b === el)),
          );
          $("#background-label").textContent = backgroundLabel();
        }),
    );
    $$("[data-pref]", modal).forEach(
      (el) =>
        (el.oninput = () => {
          let k = el.dataset.pref;
          if (el.type === "range") $("#val-" + k).value = el.value;
          change(
            k,
            k === "grid"
              ? el.value === "true"
              : el.type === "range"
                ? Number(el.value)
                : el.value,
          );
        }),
    );
    $$("[data-color]", modal).forEach(
      (el) =>
        (el.onclick = () => {
          change("accent", el.dataset.color);
          $$("[data-color]", modal).forEach(
            (b) => (b.innerHTML = b === el ? icon("check", 16) : ""),
          );
          glyphs();
        }),
    );
    $$("[data-scene]", modal).forEach(
      (el) =>
        (el.onclick = () => {
          change("scene", el.dataset.scene);
          $$("[data-scene]", modal).forEach((b) =>
            b.classList.toggle("active", b === el),
          );
        }),
    );
    $("#wallpaper").onchange = async (e) => {
      let f = e.target.files[0];
      if (!f) return;
      if (
        f.size > 8e6 ||
        !["image/jpeg", "image/webp", "image/png"].includes(f.type)
      ) {
        e.target.parentNode.prepend("Use JPG, PNG or WebP under 8 MB. ");
        return;
      }
      p.image = await fileData(f);
      change("scene", "custom");
      appearance();
    };
    $("#resetPrefs").onclick = () => {
      let d = defaults();
      for (let k of [
        "theme",
        "accent",
        "size",
        "spacing",
        "width",
        "font",
        "grid",
        "scene",
        "deskStyle",
      ])
        p[k] = d[k];
      save();
      refresh();
      appearance();
    };
  }
  function settings() {
    dialog(
      "Profile and settings",
      '<form id="settings"><label>Display name<input required maxlength="50" name="name" value="' +
        esc(S.prefs.name) +
        '"></label>' +
        actions("Save") +
        '</form><hr><h3>Workspace data</h3><p>Study OS saves your material, reading position and preferences in this browser. Export a copy before clearing site data.</p><div class="row">' +
        btn("backup", icon("download", 16) + "Export JSON", "secondary") +
        '</div><p class="small">The export includes your notes, marks, imported files, review cards and progress. It omits built-in lesson text.</p>' +
        (S.demo
          ? "<hr><h3>Example activity</h3><p>Sample progress, recent items and cards show how a study desk works. You can clear them and keep the lessons.</p>" +
            btn("clean", "Clear example activity", "secondary")
          : ""),
    );
    $("#settings").onsubmit = (e) => {
      e.preventDefault();
      S.prefs.name = e.target.elements.name.value.trim() || "Student";
      save();
      closeModal();
      refresh();
      toast("Profile saved");
    };
  }

  // Ambience

  let audioSource = null;

  const studyTools = (() => {
    const sounds = {
      rain: ["Window rain", "Soft drops and a steady shower", "cloud-rain"],
      fire: ["Fireside", "A low fire with quiet crackles", "flame"],
      waves: ["Shoreline", "Slow waves rolling onto sand", "waves"],
    };
    let context,
      playing = "",
      suspendId;
    const level = () =>
      Math.min(100, Math.max(0, Number(S.prefs.volume ?? 32) || 0));

    // Build stereo, nonmusical textures locally. Short stochastic transients are
    // layered over filtered air. Water and embers use different decay profiles.
    function soundBuffer(kind) {
      const rate = 22050,
        seconds = 17,
        count = rate * seconds;
      const buffer = context.createBuffer(2, count, rate);
      const fire = kind === "fire",
        sea = kind === "waves";
      for (let channel = 0; channel < 2; channel++) {
        const samples = buffer.getChannelData(channel);
        let low = 0,
          mid = 0,
          smooth = 0,
          burst = 0,
          pulse = 0;
        const phase = channel * 0.28;
        const rnd = Math.random;
        for (let n = 0; n < count; n++) {
          const white = 2 * rnd() - 1;
          low += 0.025 * (white - low);
          mid += 0.16 * (white - mid);
          smooth += 0.5 * (white - smooth);
          if (sea) {
            const t = (2 * Math.PI * n) / count;
            const tide =
              0.48 +
              0.36 * Math.sin(2 * t + phase) +
              0.12 * Math.sin(3 * t + phase);
            samples[n] =
              low * 0.62 +
              mid * 0.4 * tide +
              (smooth - mid) * 0.35 * tide * tide;
          } else {
            if (rnd() < (fire ? 0.00017 : 0.0018)) {
              burst = rnd() ** 2 * 0.52;
              pulse = 0;
            }
            pulse += (fire ? 0.72 : 0.08) * (burst - pulse);
            burst *= fire ? 0.988 : 0.996;
            samples[n] = fire
              ? low * 1.32 + mid * 0.065 + (white - mid) * pulse
              : low * 0.29 +
                mid * 0.31 +
                (white - mid) * 0.12 +
                (smooth - low) * pulse;
          }
        }
        // Blend the seam of each loop without a gap.
        const seam = 440;
        for (let i = 0; i < seam; i++) {
          const a = (0.5 * Math.PI * i) / seam;
          samples[i] =
            samples[count - seam + i] * Math.cos(a) + samples[i] * Math.sin(a);
        }
      }
      return buffer;
    }

    function updateSounds() {
      const top = $(".tools .sound");
      if (top) {
        top.classList.toggle("on", !!playing);
        top.title = playing ? "Ambience · " + sounds[playing][0] : "Ambience";
        top.setAttribute("aria-label", top.title);
      }
      for (const button of $$("[data-soundscape]", modal)) {
        const active = button.dataset.soundscape === playing;
        button.setAttribute("aria-pressed", String(active));
        $(".sound-control", button).innerHTML = active
          ? icon("square", 14) + "Stop"
          : icon("play", 15);
      }
      if ($("#sound-status", modal)) {
        $("#sound-status", modal).textContent = playing
          ? sounds[playing][0] + " playing"
          : "Ambience off";
        glyphs();
      }
    }

    function stopSound() {
      if (!audioSource) return;
      const at = context.currentTime;
      audioSource.gain.gain.setTargetAtTime(0, at, 0.025);
      audioSource.source.stop(at + 0.17);
      audioSource = null;
      playing = "";
      suspendId = setTimeout(() => {
        if (!audioSource && context.state === "running")
          context.suspend().catch(() => {});
      }, 250);
    }

    async function toggleSound(kind) {
      const wasActive = playing === kind;
      stopSound();
      if (wasActive) return updateSounds();
      clearTimeout(suspendId);
      let source;
      try {
        if (!context || context.state === "closed")
          context = new (window.AudioContext || window.webkitAudioContext)();
        const ready = context.resume();
        source = context.createBufferSource();
        source.buffer = soundBuffer(kind);
        source.loop = true;
        source.loopEnd =
          (source.buffer.length - 440) / source.buffer.sampleRate;
        const gain = context.createGain();
        gain.gain.value = 0;
        source.connect(gain).connect(context.destination);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
        };
        source.start();
        gain.gain.setTargetAtTime(level() / 100, context.currentTime, 0.09);
        audioSource = { source, gain };
        playing = kind;
        updateSounds();
        await ready;
      } catch {
        if (source && source !== audioSource?.source && audioSource) return;
        stopSound();
        updateSounds();
        const status = $("#sound-status", modal);
        if (status)
          status.textContent =
            "Audio unavailable. Check your browser’s sound settings.";
      }
    }

    function ambience() {
      dialog(
        "Ambience",
        `
      <div class="sound-options">${Object.entries(sounds)
        .map(
          ([id, [name, hint, symbol]]) =>
            `<button type="button" data-soundscape="${id}" aria-label="${name}" aria-pressed="false">
          <span class="sound-symbol">${icon(symbol, 22)}</span>
          <span>${name}<small>${hint}</small></span>
          <span class="sound-control" aria-hidden="true"></span>
        </button>`,
        )
        .join("")}
      </div>
      <label for="sound-volume" class="sound-label">Volume <span id="sound-level">${level()}%</span></label>
      <input type="range" min="0" max="100" value="${level()}" id="sound-volume" aria-valuetext="${level()}%">
      <div id="sound-status" role="status"></div>`,
        "study-sound",
      );
      updateSounds();
      for (const b of $$("[data-soundscape]", modal))
        b.onclick = () => toggleSound(b.dataset.soundscape);
      const slider = $("#sound-volume", modal);
      slider.oninput = () => {
        S.prefs.volume = Number(slider.value);
        if (audioSource)
          audioSource.gain.gain.setTargetAtTime(
            level() / 100,
            context.currentTime,
            0.025,
          );
        $("#sound-level", modal).textContent = level() + "%";
        slider.setAttribute("aria-valuetext", level() + "%");
      };
      slider.onchange = save;
    }

    // Store an absolute deadline so a throttled or sleeping tab stays in sync.
    const timerKey = "study-os.focus.v1";
    const validDuration = (v) => Number.isInteger(v) && v >= 1 && v <= 180;
    const presets = [15, 25, 50];
    let duration,
      remaining,
      deadline = 0,
      ticker = 0,
      initialized = false;
    function remember() {
      try {
        if (!deadline && (!remaining || remaining === duration * 60000))
          sessionStorage.removeItem(timerKey);
        else
          sessionStorage.setItem(
            timerKey,
            JSON.stringify({ duration, deadline, remaining }),
          );
      } catch {}
    }
    function initClock() {
      duration = validDuration(S.prefs.duration) ? S.prefs.duration : 25;
      remaining = duration * 60000;
      initialized = true;
      try {
        const t = JSON.parse(sessionStorage.getItem(timerKey));
        if (
          t?.duration === duration &&
          t.remaining > 0 &&
          t.remaining <= remaining &&
          Number.isFinite(t.deadline)
        ) {
          deadline = t.deadline;
          remaining = t.remaining;
        }
      } catch {}
    }
    const formatTime = (ms) => {
      const seconds = Math.ceil(ms / 1000);
      return [Math.floor(seconds / 60), seconds % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
    };
    function syncClock() {
      if (!S) return;
      if (!initialized) initClock();
      if (deadline) {
        remaining = Math.max(0, deadline - now());
        if (!remaining) {
          deadline = 0;
          remember();
          toast("Focus session complete. Time for a break.");
        }
      }
      if (deadline && !ticker) ticker = setInterval(syncClock, 250);
      if (!deadline && ticker) {
        clearInterval(ticker);
        ticker = 0;
      }

      const idle = !deadline && remaining === duration * 60000;
      const status = deadline
        ? "Focusing"
        : idle
          ? "Ready"
          : remaining
            ? "Paused"
            : "Complete";
      const time = formatTime(remaining);
      const setText = (selector, text) => {
        const el = $(selector);
        if (el && el.textContent !== text) el.textContent = text;
      };
      setText("#time", time);
      const top = $(".tools .timer");
      if (top) {
        top.classList.toggle("running", !!deadline);
        const label = "Focus timer · " + status + " · " + time;
        if (top.title !== label) {
          top.title = label;
          top.setAttribute("aria-label", label);
        }
      }
      const toggle = $("#clock-toggle", modal);
      if (!toggle) return;
      setText("#clock-time", time);
      setText("#clock-state", status);
      $("#clock-arc", modal).style.strokeDashoffset =
        100 - (100 * remaining) / (duration * 60000);
      $("#clock-reset", modal).disabled = idle;
      const action = deadline
        ? "Pause"
        : idle
          ? "Start"
          : remaining
            ? "Resume"
            : "Start again";
      if (toggle.dataset.state !== action) {
        toggle.dataset.state = action;
        toggle.innerHTML = icon(deadline ? "pause" : "play", 16) + action;
        glyphs();
      }
      for (const b of $$("[data-minutes]", modal)) {
        b.disabled = !!deadline;
        b.setAttribute(
          "aria-pressed",
          String(
            b.dataset.minutes === "custom"
              ? !presets.includes(duration)
              : Number(b.dataset.minutes) === duration,
          ),
        );
      }
    }
    function reset(minutes = duration) {
      duration = minutes;
      remaining = duration * 60000;
      deadline = 0;
      if (S.prefs.duration !== duration) {
        S.prefs.duration = duration;
        save();
      }
      remember();
      syncClock();
    }
    function timer() {
      syncClock();
      dialog(
        "Focus timer",
        `
      <div class="clock-face">
        <svg viewBox="0 0 202 202" aria-hidden="true">
          <circle cx="101" cy="101" r="98"></circle>
          <circle cx="101" cy="101" r="98" pathLength="100" id="clock-arc"></circle>
        </svg>
        <span id="clock-time" role="timer" aria-label="Time remaining"></span>
        <span id="clock-state" role="status"></span>
      </div>
      <div class="clock-presets" role="group" aria-label="Session duration">
        ${presets.map((m) => `<button type="button" data-minutes="${m}">${m} min</button>`).join("")}
        <button type="button" data-minutes="custom" aria-expanded="false" aria-controls="clock-custom">Custom</button>
      </div>
      <form id="clock-custom" hidden>
        <label for="clock-minutes">Minutes (1–180)</label>
        <input type="number" inputmode="numeric" id="clock-minutes" required min="1" max="180" step="1" value="${duration}">
        <button class="secondary" type="submit">Set</button>
      </form>
      <div class="clock-actions">
        <button type="button" class="primary" id="clock-toggle"></button>
        <button type="button" class="secondary" id="clock-reset">${icon("rotate-ccw", 16)}Reset</button>
      </div>`,
        "study-clock",
      );
      const form = $("#clock-custom", modal),
        input = $("#clock-minutes", modal);
      const custom = $('[data-minutes="custom"]', modal),
        toggle = $("#clock-toggle", modal);
      const edit = (open) => {
        custom.setAttribute("aria-expanded", String(open));
        form.hidden = !open;
        if (open) {
          input.value = duration;
          input.focus();
          input.select();
        }
      };
      const commit = () => {
        if (!form.reportValidity()) return false;
        reset(input.valueAsNumber);
        edit(false);
        return true;
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        if (commit()) toggle.focus();
      };
      for (const button of $$("[data-minutes]", modal)) {
        button.onclick = () => {
          if (button === custom) edit(form.hidden);
          else {
            edit(false);
            reset(Number(button.dataset.minutes));
          }
        };
      }
      $("#clock-reset", modal).onclick = () => {
        edit(false);
        reset();
        toggle.focus();
      };
      toggle.onclick = () => {
        if (!form.hidden && !commit()) return;
        if (deadline) {
          remaining = Math.max(0, deadline - now());
          deadline = 0;
        } else {
          if (!remaining) remaining = duration * 60000;
          deadline = now() + remaining;
        }
        remember();
        syncClock();
      };
      syncClock();
    }
    listen(document, "visibilitychange", () => {
      if (!document.hidden && initialized) syncClock();
    });
    function dispose() {
      clearInterval(ticker);
      stopSound();
      clearTimeout(suspendId);
      if (context && context.state !== "closed")
        context.close().catch(() => {});
    }
    return { ambience, timer, syncClock, dispose };
  })();

  function ambientDialog() {
    studyTools.ambience();
  }
  function timerDialog() {
    studyTools.timer();
  }
  function updateClock() {
    studyTools.syncClock();
  }

  init().catch(() => {
    if (!life.signal.aborted)
      toast("Could not initialize the study desk. Reload to retry.");
  });
  return () => {
    life.abort();
    clearTimeout(toastId);
    clearTimeout(readTimeout);
    studyTools.dispose();
    if (!saving) db?.close();
    if (readerURL) URL.revokeObjectURL(readerURL);
    document.body.classList.remove("focused", "collapsed", "drawer");
    if (globalThis.CSS?.highlights) CSS.highlights.delete("passage");
    app.replaceChildren();
    closeModal();
  };
}
