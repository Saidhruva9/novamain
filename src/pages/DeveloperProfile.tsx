import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services';
import { DeveloperProfile as DevProfileType } from '../types/indie';
import { Game } from '../types/game';
import GameCard from '../components/GameCard';
import { PlatformIcons } from '../components/Icons';

export default function DeveloperProfile() {
  const { id } = useParams<{ id: string }>();
  const [developer, setDeveloper] = useState<DevProfileType | null>(null);
  const [developerGames, setDeveloperGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchDev = async () => {
      if (!id) return;
      try {
        const [dev, allGames] = await Promise.all([
          api.getDeveloper ? api.getDeveloper(id) : Promise.resolve(null),
          api.getGames(false),
        ]);
        if (mounted) {
          setDeveloper(dev);
          setDeveloperGames(allGames.filter((g) => g.developerId === id));
          setLoading(false);
        }
      } catch {
        if (mounted) setLoading(false);
      }
    };
    fetchDev();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="empty-state py-16">
        <div className="pulse-dot mb-2" />
        <h3>Loading Developer Profile…</h3>
      </div>
    );
  }

  if (!developer) {
    return (
      <div className="empty-state">
        <span className="empty-icon text-muted">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </span>
        <h3>Developer Profile Not Found</h3>
        <p className="muted text-sm">We could not find the independent creator you requested.</p>
        <Link to="/indie" className="btn primary sm mt-3">
          Explore Indie Hub →
        </Link>
      </div>
    );
  }

  return (
    <div className="dev-profile-page-container">
      {/* Developer Hero Card */}
      <div className="dev-profile-header-card">
        <div className="dev-header-left">
          <div className="dev-avatar-lg">
            {developer.avatarUrl ? (
              <img src={developer.avatarUrl} alt={developer.name} />
            ) : (
              developer.name.charAt(0)
            )}
          </div>
          <div className="dev-info-col">
            <div className="dev-badge-row">
              <span className="dev-verified-badge">VERIFIED CREATOR</span>
              {developer.teamName && <span className="dev-team-badge">{developer.teamName}</span>}
            </div>
            <h1 className="dev-title">{developer.name}</h1>
            <p className="dev-bio-text">{developer.bio}</p>

            <div className="dev-links-row">
              {developer.portfolioUrl && (
                <a
                  href={developer.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dev-link-pill"
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                  <span>Portfolio</span>
                </a>
              )}
              {developer.socialLinks?.twitter && (
                <span className="dev-link-pill">Twitter: {developer.socialLinks.twitter}</span>
              )}
              {developer.socialLinks?.discord && (
                <span className="dev-link-pill">Discord: {developer.socialLinks.discord}</span>
              )}
            </div>
          </div>
        </div>

        <div className="dev-stats-box">
          <div className="dev-stat-number">{developerGames.length || developer.publishedGamesCount}</div>
          <div className="dev-stat-label">Published Games</div>
        </div>
      </div>

      {/* Published Titles Section */}
      <div className="mt-8">
        <div className="sec-head">
          <h2>Games by {developer.name}</h2>
          <span className="sec-badge">{developerGames.length} Available</span>
        </div>

        {developerGames.length === 0 ? (
          <div className="empty-state">
            <h3>No Published Games Yet</h3>
            <p className="muted text-sm">This creator is currently working on upcoming titles.</p>
          </div>
        ) : (
          <div className="grid">
            {developerGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
