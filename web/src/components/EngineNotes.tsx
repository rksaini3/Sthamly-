// Sthamly AI web: jawab ke neeche engine ke chhote sujhav. Ek chip (form par le jaaye), GST ka sandarbh, aur legal disclaimer.
import { Link } from "react-router-dom";
import { gstNoteFor, legalNoteFor, shortcutFor } from "../lib/engine";
import "./EngineNotes.css";

interface Props {
  userText: string;
  mode: string;
}

export function EngineNotes({ userText, mode }: Props) {
  const shortcut = shortcutFor(userText);
  const gst = gstNoteFor(userText);
  const legal = legalNoteFor(mode);
  if (shortcut === null && gst === null && legal === null) return null;

  return (
    <div className="engine-notes">
      {shortcut !== null && (
        <Link className="engine-chip" to="/plugins">
          {shortcut.label} →
        </Link>
      )}
      {gst !== null && <p className="engine-note">{gst}</p>}
      {legal !== null && <p className="engine-note">{legal}</p>}
    </div>
  );
}
