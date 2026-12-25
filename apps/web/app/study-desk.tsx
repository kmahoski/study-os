"use client";
import { useEffect, useState } from "react";
import type coursesData from "../../../content/courses.json";

// Keep this DOM subtree exclusive to the desk while its views migrate to React.
export default function StudyDesk({
  courses,
}: {
  courses: typeof coursesData;
}) {
  const [failure, setFailure] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let dispose: undefined | (() => void);
    import("../lib/workspace.mjs")
      .then(({ mountDesk }) => {
        if (!cancelled) dispose = mountDesk(structuredClone(courses));
      })
      .catch(() => {
        if (!cancelled) setFailure(true);
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [courses]);
  return (
    <>
      <a href="#content" className="skip">
        Skip to content
      </a>
      <div id="app" />
      <dialog id="modal" />
      <div id="toast" role="status" aria-live="polite" />
      {failure && (
        <p role="alert">
          The desk could not open. Please reload, or visit the{" "}
          <a href="/atlas">lesson atlas</a>.
        </p>
      )}
      <noscript>Enable JavaScript for the study desk.</noscript>
    </>
  );
}
