import courses from "../../../../content/courses.json";
import TopicBrowser, { type Topic } from "./TopicBrowser";

export const metadata = { title: "Lesson Atlas · Study OS" };

export default function LessonAtlas() {
  // Only the catalog belongs in this view. Reader state stays in its local store.
  const topics: Topic[] = courses.flatMap((course) =>
    course.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      subject: course.title,
      subjectId: course.id,
      summary: lesson.summary,
      headings: lesson.sections.map((section) => section.heading),
      related: lesson.related,
    })),
  );
  return <TopicBrowser topics={topics} />;
}
