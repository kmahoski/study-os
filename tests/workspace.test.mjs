import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM } from "jsdom";
import { IDBFactory } from "fake-indexeddb";
import katex from "katex";

const courses = JSON.parse(
  readFileSync(new URL("../content/courses.json", import.meta.url)),
);
const lessons = courses.flatMap((s) => s.lessons);
test("every related lesson resolves and every check has a defensible index", () => {
  const ids = new Set(lessons.map((l) => l.id));
  assert.equal(ids.size, lessons.length);
  for (const l of lessons) {
    assert.ok(
      l.sections.length > 0 && l.summary && l.why && l.options[l.answer],
    );
    for (const id of l.related) assert.ok(id !== l.id && ids.has(id));
  }
});
test("render the complete math corpus with strict syntax", () => {
  let count = 0;
  for (const l of lessons)
    for (const s of l.sections)
      if (s.formula) {
        katex.renderToString(s.formula, {
          strict: "error",
          throwOnError: true,
          trust: false,
        });
        count++;
      }
  assert.ok(count >= 53);
});
const waitFor = async (fn) => {
  for (let i = 0; i < 100; i++) {
    if (fn()) return;
    await delay(20);
  }
  throw Error("Timed out waiting for desk state");
};
test("fresh desk, saved styles, graph experiment, quiz, markdown and recall", async (t) => {
  const dom = new JSDOM(
    '<body><a class="skip"></a><div id="app"></div><dialog id="modal"></dialog><div id="toast"></div></body>',
    { url: "http://localhost/" },
  );
  const { window: w } = dom;
  const q = (s) => w.document.querySelector(s);
  const click = (s) => {
    assert.ok(q(s), "Missing " + s);
    q(s).click();
  };
  const action = (id) => click('[data-act="' + id + '"]');
  const errors = [];
  w.addEventListener("error", (e) => errors.push(e.message));
  Object.assign(globalThis, { window: w, indexedDB: new IDBFactory() });
  for (const key of [
    "document",
    "Element",
    "Node",
    "NodeFilter",
    "HTMLElement",
    "HTMLTemplateElement",
    "HTMLDialogElement",
    "location",
    "sessionStorage",
    "DOMParser",
    "FormData",
    "Event",
    "XMLSerializer",
    "SVGElement",
    "Text",
  ])
    globalThis[key] = w[key];
  globalThis.getSelection = () => w.getSelection();
  globalThis.scrollY = 0;
  globalThis.innerHeight = 900;
  globalThis.innerWidth = 1200;
  globalThis.scrollTo = w.scrollTo = () => {};
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const { mountDesk } = await import("../apps/web/lib/workspace.mjs");
  let destroy = mountDesk(structuredClone(courses));
  t.after(() => {
    destroy();
    w.close();
  });
  await waitFor(() => q(".desk-resume"));
  assert.equal(q("main img"), null);
  assert.ok(q('a[href="/atlas"]'));
  action("appearance");
  click('[data-desk="illustrated"]');
  action("close");
  assert.ok(q(".hero"));
  assert.equal(w.document.querySelectorAll(".course-card img").length, 4);
  const beforeUnload = () => new w.Event("beforeunload", { cancelable: true });
  assert.equal(w.dispatchEvent(beforeUnload()), false);
  await waitFor(() => q("#app").dataset.saveState === "saved");
  assert.equal(w.dispatchEvent(beforeUnload()), true);
  destroy();
  destroy = mountDesk(structuredClone(courses));
  await waitFor(() => q(".hero"));
  action("appearance");
  click("#resetPrefs");
  action("close");
  assert.equal(q("main img"), null);
  action("open:gnn");
  await waitFor(() => q("#mean"));
  assert.ok(q(".katex"));
  assert.match(q("#mean").textContent, /5\.5/);
  q(".reading").value = 7;
  q(".reading").dispatchEvent(new w.Event("input"));
  assert.match(q("#mean").textContent, / = 6$/);
  action("answer:2");
  assert.ok(q(".good"));
  action("newnote:ml:gnn");
  q("#noteForm input[name=title]").value = "Local reasoning";
  q("#noteForm textarea").value =
    "**Proof** and [[Graph Attention]]\n\n<script>bad()</script>";
  click("#previewMode");
  assert.ok(q("#preview strong"));
  assert.ok(q('#preview [data-act="open:gat"]'));
  assert.equal(q("#preview script"), null);
  click("#noteForm .primary");
  assert.match(q(".rail").textContent, /Local reasoning/);
  action("go:review");
  await waitFor(() => q(".flash"));
  action("reveal");
  action("grade:good");
  assert.match(q(".pagehead").textContent, /3 due now/);
  action("card");
  q("#reviewForm [name=front]").value = "What is special about an eigenvector?";
  q("#reviewForm [name=back]").value = "Personal answer";
  click("#reviewForm .primary");
  action("settings");
  action("clean");
  click("#ok");
  assert.match(q(".pagehead").textContent, /1 due now · 1 card/);
  assert.match(q(".flash").textContent, /What is special about an eigenvector/);
  await waitFor(() => q("#app").dataset.saveState === "saved");
  assert.deepEqual(errors, []);
});
