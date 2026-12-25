import courses from "../../../content/courses.json";
import StudyDesk from "./study-desk";
export default function Home() {
  return <StudyDesk courses={courses} />;
}
