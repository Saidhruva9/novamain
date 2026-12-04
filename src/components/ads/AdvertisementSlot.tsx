import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services';
import { PromotionCampaign, AdPlacement } from '../../types/ads';
import { useApp } from '../../store';

interface AdvertisementSlotProps {
  placement: AdPlacement;
  className?: string;
  forceShowEmpty?: boolean;
}

export default function AdvertisementSlot({ placement, className = '', forceShowEmpty = false }: AdvertisementSlotProps) {
  const { isAdmin } = useApp();
  const [campaign, setCampaign] = useState<PromotionCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [hideEmptyPreference, setHideEmptyPreference] = useState(false);

  useEffect(() => {
    let mounted = true;

    // Check user/admin display preference for empty ad spaces
    try {
      const pref = localStorage.getItem('nova.hide_empty_ads');
      if (pref === 'true') setHideEmptyPreference(true);
    } catch {
      // Default to false (show clean reserved space)
    }

    if (api.getPromotions) {
      api.getPromotions(placement).then((promos) => {
        if (mounted) {
          setCampaign(promos && promos.length > 0 ? promos[0] : null);
          setLoading(false);
        }
      }).catch(() => {
        if (mounted) setLoading(false);
      });
    } else {
      setLoading(false);
    }
    return () => {
      mounted = false;
    };
  }, [placement]);

  const handleAdClick = () => {
    if (campaign && api.recordAdClick) {
      api.recordAdClick(campaign.id);
    }
  };

  // Helper for IAB dimensions label
  const getDimensionsLabel = (p: AdPlacement): string => {
    switch (p) {
      case 'top_banner':
        return '728 × 90 Leaderboard (Desktop) · 320 × 50 (Mobile)';
      case 'mid_banner':
        return '728 × 90 / 970 × 90 Super Leaderboard';
      case 'lower_banner':
        return '728 × 90 Leaderboard (Responsive)';
      case 'promo_card':
        return 'Responsive Sponsored Showcase · High Impact Card';
      case 'sidebar_ad':
        return '300 × 250 / 160 × 600 Skyscraper';
      case 'game_details_ad':
        return '728 × 90 Responsive Banner (Out of Viewport)';
      default:
        return 'Standard Responsive IAB Ad Unit';
    }
  };

  // If loading, don't flash layout shift
  if (loading) {
    return null;
  }

  // --- State 1: Active External Ad Network Snippet / Iframe ---
  if (campaign && campaign.active && campaign.adFormat === 'ad_network_tag' && campaign.adSnippet) {
    return (
      <div className={`ad-network-wrapper ad-placement-${placement} ${className}`} id={`ad-${placement}`}>
        <div className="ad-meta-bar">
          <div className="flex items-center gap-1.5">
            <span className="ad-tag-pill">ADVERTISEMENT</span>
            <span className="ad-sponsor-label">
              {campaign.advertiserName ? `Sponsored by ${campaign.advertiserName}` : 'Real-Time External Ad Network'}
            </span>
          </div>
          <span className="ad-choices-text" title="AdChoices Disclosure">AdChoices ⓘ</span>
        </div>
        <div className="ad-iframe-frame">
          <iframe
            srcDoc={campaign.adSnippet}
            title={`Advertisement - ${campaign.title}`}
            sandbox="allow-scripts allow-popups allow-forms"
            scrolling="no"
            className="w-full border-none overflow-hidden"
            style={{
              minHeight: placement === 'top_banner' || placement === 'mid_banner' || placement === 'lower_banner' ? '90px' : '250px',
            }}
          />
        </div>
      </div>
    );
  }

  // --- State 2: Active Direct Commercial Partner Creative ---
  if (campaign && campaign.active) {
    const advertiserDisplay = campaign.advertiserName || campaign.sponsorName || 'External Advertiser';

    return (
      <div className={`ad-slot-wrapper ad-placement-${placement} ${className}`} id={`ad-${placement}`}>
        {/* Real-Time Advertising Disclosure Bar */}
        <div className="ad-meta-bar">
          <div className="flex items-center gap-2">
            <span className="ad-tag-pill">ADVERTISEMENT</span>
            <span className="ad-sponsor-label">
              SPONSORED BY <strong>{advertiserDisplay.toUpperCase()}</strong>
            </span>
            {campaign.badge && <span className="ad-badge-pill">{campaign.badge}</span>}
          </div>
          <div className="flex items-center gap-2">
            <span className="ad-verified-tag">External Partner ↗</span>
            <span className="ad-choices-text" title="Interest-based advertising disclosure">AdChoices ⓘ</span>
          </div>
        </div>

        {/* Clickable Advertiser Creative Container */}
        <a
          href={campaign.targetUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="ad-slot-link"
          onClick={handleAdClick}
          title={`Visit ${advertiserDisplay}`}
        >
          <div className="ad-slot-container">
            <div className="ad-content-box">
              {campaign.imageUrl && (
                <div className="ad-image-wrap">
                  <img src={campaign.imageUrl} alt={campaign.title} loading="lazy" />
                </div>
              )}
              <div className="ad-text-block">
                <div className="flex items-center gap-2">
                  <h4 className="ad-title">{campaign.title}</h4>
                  <span className="ad-brand-flag">{advertiserDisplay}</span>
                </div>
                {campaign.desc && <p className="ad-desc">{campaign.desc}</p>}
              </div>
              <div className="ad-cta-wrap">
                <span className="ad-cta-btn">
                  <span>{campaign.ctaText || 'Visit Advertiser'}</span>
                  <span className="ml-1 text-xs">↗</span>
                </span>
              </div>
            </div>
          </div>
        </a>
      </div>
    );
  }

  // --- State 3: Hide empty ad slots unless explicitly forced ---
  if (!forceShowEmpty || hideEmptyPreference) {
    return null;
  }

  return (
    <div className={`ad-slot-wrapper ad-placement-${placement} ${className}`} id={`ad-empty-${placement}`}>
      <div className={`ad-empty-reservation-box ad-empty-${placement}`}>
        <div className="ad-empty-header">
          <div className="flex items-center gap-2">
            <span className="ad-tag-pill">ADVERTISEMENT SPACE</span>
            <span className="ad-dim-badge">{getDimensionsLabel(placement)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="ad-status-indicator">
              <span className="pulse-dot green" />
              <span>Real-Time Ad Network Ready</span>
            </span>
            <span className="ad-choices-text" title="Real-time advertiser placement">AdChoices ⓘ</span>
          </div>
        </div>

        <div className="ad-empty-body">
          <div className="ad-empty-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          </div>
          <div className="ad-empty-details">
            <div className="ad-empty-title">Reserved Advertising Placement</div>
            <div className="ad-empty-desc">
              Slot ID: <code>ad-slot-{placement}</code> · Real-time advertiser container awaiting Google AdSense, Prebid, or Direct Sponsor tag.
            </div>
          </div>
          {isAdmin && (
            <Link to="/admin" className="ad-admin-config-btn" title="Open Admin Dashboard to configure this placement">
              <span>Configure Ad in Admin</span>
              <span className="text-xs">↗</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
