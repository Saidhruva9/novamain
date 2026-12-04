import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services';
import { Game } from '../types/game';
import { DeveloperProfile } from '../types/indie';
import GameCard from '../components/GameCard';
import { Section } from './Home';
import { PlatformIcons } from '../components/Icons';
import AdvertisementSlot from '../components/ads/AdvertisementSlot';
import PromotionalBanner from '../components/ads/PromotionalBanner';

export default function IndieHub() {
  const [indieGames, setIndieGames] = useState<Game[]>([]);
  const [developers, setDevelopers] = useState<DeveloperProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        const [games, devs] = await Promise.all([
          api.getIndieGames ? api.getIndieGames() : Promise.resolve([]),
          api.getDevelopers ? api.getDevelopers() : Promise.resolve([]),
        ]);
        if (mounted) {
          setIndieGames(games);
          setDevelopers(devs);
          setLoading(false);
        }
      } catch {
        if (mounted) setLoading(false);
      }
    };
    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  const featuredIndie = indieGames.slice(0, 4);
  const trendingIndie = indieGames.filter((g) => g.trending);
  const recentIndie = indieGames.slice(0, 8);

  return (
    <div className="indie-hub-page-container">
      {/* Top Banner Advertisement */}
      <AdvertisementSlot placement="top_banner" className="mb-6" />

      {/* Hero Section */}
      <div className="indie-hero-card">
        <div className="indie-hero-badge">
          <span>COMMUNITY INDIE HUB</span>
        </div>
        <h1 className="indie-hero-title">Discover the Next Generation of Indie Games</h1>
        <p className="indie-hero-desc">
          Explore creative games built by independent developers and discover the next big gaming experience.
          Play unique browser-native experiments and vote for your favorite community creations.
        </p>

        <div className="indie-hero-actions">
          <button
            type="button"
            className="btn primary lg"
            onClick={() => {
              document.getElementById('explore-indie')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Explore Indie Games
          </button>
          <Link to="/indie/submit" className="btn secondary lg">
            <span>Submit Your Game</span>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </Link>
        </div>

        {/* Developer Network Stats */}
        <div className="indie-stats-strip">
          <div className="indie-stat-item">
            <span className="stat-val">{indieGames.length}</span>
            <span className="stat-lbl">Live Indie Titles</span>
          </div>
          <div className="indie-stat-item">
            <span className="stat-val">{developers.filter((d) => (d.publishedGamesCount ?? 0) > 0).length}</span>
            <span className="stat-lbl">Verified Studios</span>
          </div>
          <div className="indie-stat-item">
            <span className="stat-val">100%</span>
            <span className="stat-lbl">Independent</span>
          </div>
          <div className="indie-stat-item">
            <span className="stat-val">Direct</span>
            <span className="stat-lbl">Community Voting</span>
          </div>
        </div>
      </div>

      {/* Developer Spotlight Carousel/Grid (Shown dynamically when verified studios have published titles) */}
      {developers.filter((d) => (d.publishedGamesCount ?? 0) > 0).length > 0 && (
        <Section title="Developer Spotlight" badge="Verified Studios">
          <div className="dev-spotlight-grid">
            {developers
              .filter((d) => (d.publishedGamesCount ?? 0) > 0)
              .map((dev) => (
                <div key={dev.id} className="dev-card">
                  <div className="dev-card-header">
                    <div className="dev-avatar-circle">
                      {dev.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="dev-name">{dev.name}</h4>
                      {dev.teamName && <span className="dev-team">{dev.teamName}</span>}
                    </div>
                  </div>
                  <p className="dev-bio">{dev.bio}</p>
                  <div className="dev-card-footer">
                    <span className="dev-games-count">
                      {PlatformIcons.gamepad} {dev.publishedGamesCount} Published
                    </span>
                    <Link to={`/developer/${dev.id}`} className="dev-profile-link">
                      View Profile →
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        </Section>
      )}

      {/* Mid Banner Advertisement Slot */}
      <AdvertisementSlot placement="mid_banner" className="my-8" />

      {/* Featured Indie Games */}
      <div id="explore-indie">
        <Section title="Featured Indie Games" badge="Spotlight">
          {loading ? (
            <div className="empty-state py-12">
              <div className="pulse-dot mb-2" />
              <h3>Loading Indie Games…</h3>
            </div>
          ) : indieGames.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon text-muted">
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </span>
              <h3>No Indie Games Published Yet</h3>
              <p className="muted text-sm">
                Are you an independent developer? Be the first to publish your HTML5 or WebGL game to NOVA!
              </p>
              <Link to="/indie/submit" className="btn primary sm mt-3">
                Submit Your Indie Game →
              </Link>
            </div>
          ) : (
            <div className="grid">
              {indieGames.map((g) => (
                <div key={g.id} className="indie-game-card-wrapper">
                  <GameCard game={g} />
                  {g.developerName && (
                    <div className="indie-creator-bar">
                      <span>Dev: </span>
                      {g.developerId ? (
                        <Link to={`/developer/${g.developerId}`} className="creator-link">
                          {g.developerName}
                        </Link>
                      ) : (
                        <span className="creator-name">{g.developerName}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>

      {/* Developer Grants Callout Banner */}
      <PromotionalBanner placement="lower_banner" className="my-8" />
    </div>
  );
}
