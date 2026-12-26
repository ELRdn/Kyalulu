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
  priority = false,
  saved,
}: {
  id: string;
  displayName: string;
  hook: string;
  creator?: string;
  tags?: string[];
  portraitUrl?: string | null;
  priority?: boolean;
  talks?: number;
  saved?: boolean;
}) {
  return (
    <Link to={`/characters/${encodeURIComponent(id)}`} className="k-media-card k-char-card">
      <div className="k-media-card__art">
        <CharacterArt id={id} name={displayName} src={portraitUrl} eager={priority}
          sizes="(max-width: 767px) calc((100vw - 47px) / 2), 250px" />
        {saved && <span className="k-char-card__saved"><Icon name="bookmark" size={17} fill="currentColor" /></span>}
      </div>
      <div className="k-media-card__body">
        <div className="k-media-card__title">{displayName}</div>
        <div className="k-media-card__hook">{hook}</div>
      </div>
    </Link>
  );
}
