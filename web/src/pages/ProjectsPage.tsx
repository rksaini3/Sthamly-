// Sthamly AI web: "प्रोजेक्ट" ka alag page (sidebar se khulta hai, settings se alag).
// Har project mein apne instructions hote hain; unke chats project ke andar rehte hain.
import { Link } from "react-router-dom";
import { ProjectsSettings } from "../components/ProjectsSettings";
import { useLang } from "../lib/langContext";
import "./ProjectsPage.css";

export function ProjectsPage() {
  const { lang } = useLang();
  return (
    <main className="projects-page">
      <header className="projects-head">
        <Link to="/" className="projects-back">{lang === "en" ? "← Back to chat" : "← वापस चैट पर"}</Link>
        <h1>{lang === "en" ? "Projects" : "प्रोजेक्ट"}</h1>
        <p className="muted small">एक प्रोजेक्ट में एक बार निर्देश लिखें, वो उसकी हर चैट में लागू होंगे।</p>
      </header>
      <section className="projects-body">
        <ProjectsSettings />
      </section>
    </main>
  );
}
