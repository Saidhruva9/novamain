export type AdPlacement =
  | 'top_banner'
  | 'hero_promo'
  | 'mid_banner'
  | 'promo_card'
  | 'indie_sponsor'
  | 'lower_banner'
  | 'sidebar_card'
  | 'sidebar_ad'
  | 'game_details_ad';

export type AdFormat = 'direct_advertiser' | 'ad_network_tag';

export interface PromotionCampaign {
  id: string;
  title: string;
  desc?: string;
  imageUrl?: string;
  ctaText: string;
  targetUrl: string;
  placement: AdPlacement;
  active: boolean;
  startDate?: string;
  endDate?: string;
  isExternalAd?: boolean;
  advertiserName?: string;
  sponsorName?: string;
  adFormat?: AdFormat;
  adSnippet?: string; // HTML, iframe tag, or script snippet from third-party ad networks (AdSense, Prebid, etc.)
  badge?: string;
  impressionCount?: number;
  clickCount?: number;
}
