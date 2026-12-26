import CharacterArt from './CharacterArt';
import Icon from './Icon';
import { Link } from "react-router-dom";
import "./ui.css";

/** Image first, then the name and the author's one-line scene (docs/MOBILE_UX_SPEC.md §5.1). */
export default function CharacterCard({
  id,
  displayName,
  hook,
  portraitUrl,
  saved,
}: {
  id: string;
  displayName: string;
  hook: string;
  creator?: string;
  tags?: string[];
  portraitUrl?: string | null;
  talks?: number;
  saved?: boolean;
}) {
  return (
    <Link to={`/characters/${encodeURIComponent(id)}`} className="k-media-card k-char-card">
      <div className="k-media-card__art">
        <CharacterArt id={id} name={displayName} src={portraitUrl} />
        {saved && <span className="k-char-card__saved"><Icon name="bookmark" size={17} fill="currentColor" /></span>}
      </div>
      <div className="k-media-card__body">
        <div className="k-media-card__title">{displayName}</div>
        <div className="k-media-card__hook">{hook}</div>
      </div>
    </Link>
  );
}
