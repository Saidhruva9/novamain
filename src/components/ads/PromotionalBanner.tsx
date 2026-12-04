import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services';
import { PromotionCampaign } from '../../types/ads';

interface PromotionalBannerProps {
  placement?: 'hero_promo' | 'mid_banner' | 'lower_banner';
  campaignOverride?: PromotionCampaign;
  className?: string;
}

export default function PromotionalBanner({
  placement = 'hero_promo',
  campaignOverride,
  className = '',
}: PromotionalBannerProps) {
  const [campaign, setCampaign] = useState<PromotionCampaign | null>(campaignOverride || null);

  useEffect(() => {
    if (campaignOverride) {
      setCampaign(campaignOverride);
      return;
    }

    let mounted = true;
    if (api.getPromotions) {
      api.getPromotions(placement).then((promos) => {
        if (mounted && promos && promos.length > 0) {
          setCampaign(promos[0]);
        }
      });
    }
    return () => {
      mounted = false;
    };
  }, [placement, campaignOverride]);

  if (!campaign || !campaign.active) {
    return null;
  }

  const isExternal = campaign.isExternalAd || campaign.targetUrl.startsWith('http');

  const bannerInner = (
    <div className={`promo-banner-card promo-${placement} ${className}`}>
      <div className="promo-banner-glow" />
      <div className="promo-banner-content">
        <div className="promo-tag-row">
          <span className="promo-official-tag">{campaign.badge || 'PROMOTION'}</span>
          {campaign.isExternalAd && <span className="ad-sponsor-label">Sponsored</span>}
        </div>
        <h3 className="promo-banner-title">{campaign.title}</h3>
        {campaign.desc && <p className="promo-banner-desc">{campaign.desc}</p>}
      </div>

      <div className="promo-banner-action">
        <span className="btn primary sm">{campaign.ctaText || 'Discover More →'}</span>
      </div>
    </div>
  );

  if (isExternal) {
    return (
      <a
        href={campaign.targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="promo-banner-link"
      >
        {bannerInner}
      </a>
    );
  }

  return (
    <Link to={campaign.targetUrl} className="promo-banner-link">
      {bannerInner}
    </Link>
  );
}
