"use client";

import { useRef, useState } from "react";
import styles from "./atlas.module.css";

export interface Topic {
  id: string;
  title: string;
  subject: string;
  subjectId: string;
  summary: string;
  headings: string[];
  related: string[];
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[’']/g, "").replace(/[-–]/g, " ").trim();
}

export default function TopicBrowser({ topics }: { topics: Topic[] }) {
  const [subject, setSubject] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("gnn");
  const preview = useRef<HTMLHeadingElement>(null);
  const subjects = Array.from(
    new Map(topics.map((t) => [t.subjectId, t.subject] as const)),
  );
  const words = normalize(query).split(/\s+/);
  const matches = topics.filter((topic) => {
    if (subject && topic.subjectId !== subject) return false;
    const text = normalize(
      [topic.title, topic.subject, topic.summary, ...topic.headings].join(" "),
    );
    return words.every((word) => text.includes(word));
  });
  const current = matches.find((topic) => topic.id === selected) ?? matches[0];

  function choose(id: string, followLink = false) {
    if (followLink) {
      setSubject("");
      setQuery("");
    }
    setSelected(id);
    requestAnimationFrame(() => {
      const heading = preview.current;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      const { top, bottom } = heading.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight)
        heading.scrollIntoView({ block: "start" });
    });
  }

  function connections(title: string, items: Topic[]) {
    if (!items.length) return null;
    return (
      <section className={styles.connections}>
        <h3>{title}</h3>
        {items.map((topic) => (
          <button
            type="button"
            key={topic.id}
            onClick={() => choose(topic.id, true)}
          >
            <span>{topic.title}</span>
            <small>{topic.subject}</small>
          </button>
        ))}
      </section>
    );
  }

  return (
    <main className={styles.atlas} id="content">
      <header className={styles.header}>
        <a href="/#desk">Study desk</a>
        <span>
          {subjects.length} subjects · {topics.length} lessons
        </span>
      </header>
      <h1>Lesson Atlas</h1>
      <p>Browse the curriculum and follow an idea into another lesson.</p>
      <div className={styles.controls}>
        <input
          type="search"
          aria-label="Search the lesson catalog"
          placeholder="Search titles, summaries and section headings"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="Filter by subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        >
          <option value="">All subjects</option>
          {subjects.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.layout}>
        <section aria-label="Search results" className={styles.results}>
          <div className={styles.count}>
            <span role="status">
              {matches.length} {matches.length === 1 ? "lesson" : "lessons"}
            </span>
            {(query || subject) && (
              <button
                type="button"
                onClick={() => {
                  setSubject("");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
          <div className={styles.list}>
            {matches.map((topic) => (
              <button
                key={topic.id}
                type="button"
                aria-pressed={current?.id === topic.id}
                onClick={() => choose(topic.id)}
              >
                <small>{topic.subject}</small>
                <span>{topic.title}</span>
              </button>
            ))}
          </div>
        </section>

        {current ? (
          <article className={styles.preview}>
            <div className={styles.subject}>{current.subject}</div>
            <h2 tabIndex={-1} ref={preview}>
              {current.title}
            </h2>
            <p>{current.summary}</p>
            <div className={styles.actions}>
              <a className={styles.open} href={"/#read/" + current.id}>
                Open lesson
              </a>
            </div>
            <h3>In this lesson</h3>
            <ul>
              {current.headings.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
            {connections(
              "Related lessons",
              topics.filter((topic) => current.related.includes(topic.id)),
            )}
            {connections(
              "Other lessons linking here",
              topics.filter(
                (topic) =>
                  topic.related.includes(current.id) &&
                  !current.related.includes(topic.id),
              ),
            )}
          </article>
        ) : (
          <p className={styles.preview}>
            No matching lessons. Try another topic or clear the subject filter.
          </p>
        )}
      </div>
    </main>
  );
}
