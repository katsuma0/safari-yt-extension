// One list drives everything: the popup renders it, the content script
// turns the enabled entries into a single stylesheet. Nothing polls the page,
// so YouTube stays as fast as it was before you installed this.
(() => {
  const HOME = 'ytd-browse[page-subtype="home"]';
  const SUBS = 'ytd-browse[page-subtype="subscriptions"]';
  const META = 'ytd-watch-metadata';
  const GRAY = 'filter:grayscale(1)!important';

  const GROUPS = [
    { id: 'general', label: 'Everywhere' },
    { id: 'home', label: 'Homepage' },
    { id: 'video', label: 'Video page' },
    { id: 'player', label: 'Player' },
    { id: 'search', label: 'Search and subscriptions' },
    { id: 'chrome', label: 'Header and sidebar' }
  ];

  const SETTINGS = [
    // Everywhere
    {
      id: 'hideShorts', group: 'general', on: true,
      label: 'Hide Shorts',
      hint: "Shelves, sidebar links, search results. They're just gone.",
      hide: [
        'ytd-rich-shelf-renderer[is-shorts]',
        'ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])',
        'ytd-reel-shelf-renderer',
        'grid-shelf-view-model:has(a[href^="/shorts/"])',
        'ytd-rich-item-renderer:has(a[href^="/shorts/"])',
        'ytd-video-renderer:has(a[href^="/shorts/"])',
        'ytd-grid-video-renderer:has(a[href^="/shorts/"])',
        'ytd-compact-video-renderer:has(a[href^="/shorts/"])',
        'ytd-guide-entry-renderer:has(a[title="Shorts"])',
        'ytd-mini-guide-entry-renderer[aria-label="Shorts"]',
        'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])',
        'yt-tab-shape[tab-title="Shorts"]',
        'yt-chip-cloud-chip-renderer:has([title="Shorts"])'
      ]
    },
    {
      id: 'redirectShorts', group: 'general', on: true,
      label: 'Open Shorts in the normal player',
      hint: "If you land on a Short anyway, you get a regular video page. No swipe feed.",
      js: true
    },
    {
      id: 'watchTimer', group: 'general', on: true,
      label: 'Show time wasted today',
      hint: "A counter next to the search bar. It ticks every second a video plays and resets at 6am.",
      js: true
    },
    {
      id: 'showWeekly', group: 'general',
      label: 'Show the weekly total too',
      hint: "Adds this week's damage next to today's.",
      js: true
    },
    {
      id: 'weekResetDay', group: 'general', type: 'select', value: 1,
      label: 'Week resets on',
      hint: 'At 6am, same as the daily counter.',
      options: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      js: true
    },
    {
      id: 'grayscalePage', group: 'general',
      label: 'Grayscale everything',
      hint: 'The whole site in black and white. Less candy, less pull.',
      css: `html{${GRAY}}`
    },
    {
      id: 'grayscaleThumbs', group: 'general',
      label: 'Grayscale thumbnails',
      hint: "Thumbnails are ads for your attention. Mute them.",
      css: `ytd-thumbnail img,yt-thumbnail-view-model img,.ytp-videowall-still-image,.ytp-modern-videowall-still-image{${GRAY}}`
    },
    {
      id: 'hideThumbs', group: 'general',
      label: 'Hide thumbnails',
      hint: 'Pick videos by title alone.',
      hide: ['ytd-thumbnail', 'ytd-playlist-thumbnail', 'yt-thumbnail-view-model', '.yt-lockup-view-model__content-image']
    },
    {
      id: 'hideAds', group: 'general',
      label: 'Hide promo slots',
      hint: "Clears sponsored cards and banners from feeds. It doesn't block video ads.",
      hide: [
        'ytd-ad-slot-renderer',
        'ytd-rich-item-renderer:has(ytd-ad-slot-renderer)',
        'ytd-in-feed-ad-layout-renderer',
        'ytd-statement-banner-renderer',
        'ytd-banner-promo-renderer',
        'ytd-promoted-sparkles-web-renderer',
        '#masthead-ad',
        '#player-ads'
      ]
    },

    // Homepage
    {
      id: 'homeHideFeed', group: 'home',
      label: 'Hide the home feed',
      hint: 'A blank homepage. You search for what you want or you leave.',
      hide: [`${HOME} ytd-rich-grid-renderer`]
    },
    {
      id: 'homeNoInfinite', group: 'home', on: true,
      label: 'Stop infinite scroll',
      hint: "You get the first batch of videos and that's it. No scrolling until something looks good.",
      hide: [`${HOME} ytd-continuation-item-renderer`]
    },
    {
      id: 'homeHideChips', group: 'home',
      label: 'Hide the topic chips',
      hint: 'The row of categories above the feed.',
      hide: [`${HOME} ytd-feed-filter-chip-bar-renderer`, `${HOME} #header.ytd-rich-grid-renderer`]
    },
    {
      id: 'homeHideShelves', group: 'home',
      label: 'Hide extra shelves',
      hint: 'Breaking news, games, "for you" rows. Videos only.',
      hide: [`${HOME} ytd-rich-section-renderer`]
    },

    // Video page
    {
      id: 'videoHideTitle', group: 'video',
      label: 'Hide the title',
      hide: [`${META} #title`]
    },
    {
      id: 'videoHideSuperTitle', group: 'video',
      label: 'Hide hashtags above the title',
      hide: [`${META} #super-title`, 'ytd-watch-flexy .super-title']
    },
    {
      id: 'videoHideViews', group: 'video',
      label: 'Hide views and date',
      hide: [`${META} #info-container`, `${META} #view-count`, `${META} #date-text`]
    },
    {
      id: 'videoHideDescription', group: 'video',
      label: 'Hide the description',
      hide: [`${META} #bottom-row`, `${META} #description`]
    },
    {
      id: 'videoHideChannel', group: 'video',
      label: 'Hide the channel',
      hint: "No avatar, no name, no subscribe button. You can't click through to the channel.",
      hide: [`${META} #owner`]
    },
    {
      id: 'videoHideButtons', group: 'video',
      label: 'Hide the action buttons',
      hint: 'Like, share, download, clip and the rest.',
      hide: [`${META} #actions`]
    },
    {
      id: 'videoHideSuggestions', group: 'video',
      label: 'Hide suggested videos',
      hint: "The sidebar rabbit hole. This is the one that matters most.",
      hide: ['ytd-watch-flexy #related', 'ytd-watch-next-secondary-results-renderer']
    },
    {
      id: 'videoNoInfiniteSuggestions', group: 'video',
      label: 'Stop suggestions from loading more',
      hint: 'Keep the first batch, drop the endless tail.',
      hide: ['ytd-watch-flexy #related ytd-continuation-item-renderer']
    },
    {
      id: 'videoHideComments', group: 'video',
      label: 'Hide comments',
      hide: ['ytd-watch-flexy ytd-comments', 'ytd-watch-flexy #comments', 'ytd-engagement-panel-section-list-renderer[target-id*="comments"]']
    },
    {
      id: 'videoHideChat', group: 'video',
      label: 'Hide live chat',
      hide: ['ytd-watch-flexy #chat-container', 'ytd-live-chat-frame']
    },
    {
      id: 'videoHidePlaylist', group: 'video',
      label: 'Hide the playlist panel',
      hide: ['ytd-watch-flexy ytd-playlist-panel-renderer']
    },
    {
      id: 'videoHideMerch', group: 'video',
      label: 'Hide merch, tickets and offers',
      hide: ['ytd-merch-shelf-renderer', 'ytd-watch-flexy #ticket-shelf', 'ytd-watch-flexy #offer-module', 'ytd-watch-flexy #clarify-box', 'ytd-watch-flexy #donation-shelf']
    },

    // Player
    {
      id: 'grayscaleVideo', group: 'player',
      label: 'Grayscale video',
      hint: 'Every video plays in black and white. Same content, less stimulation.',
      css: `.html5-video-player video{${GRAY}}`
    },
    {
      id: 'theaterDefault', group: 'player',
      label: 'Open videos in theater mode',
      hint: "Every video you click starts wide. You can still shrink one with the player button.",
      js: true
    },
    {
      id: 'playerNoAmbient', group: 'player', on: true,
      label: 'Kill the glow behind the video',
      hint: "Ambient mode bleeds the video's colors into the page. This gives you a flat background.",
      hide: ['#cinematics', '#cinematics-container', '#cinematics-full-bleed-container']
    },
    {
      id: 'playerHideEndscreen', group: 'player', on: true,
      label: 'Hide the end screen wall',
      hint: 'The grid of videos that shows up when yours ends.',
      hide: ['.html5-endscreen', '.ytp-endscreen-content', '.ytp-fullscreen-grid', '.ytp-autonav-endscreen-upnext-container']
    },
    {
      id: 'playerHideEndCards', group: 'player',
      label: 'Hide end cards',
      hint: "The boxes creators pin over the last seconds of a video.",
      hide: ['.ytp-ce-element']
    },
    {
      id: 'playerHideInfoCards', group: 'player',
      label: 'Hide info cards',
      hide: ['.ytp-cards-button', '.ytp-cards-teaser', '.iv-drawer']
    },
    {
      id: 'playerHidePauseOverlay', group: 'player',
      label: 'Hide "more videos" on pause',
      hide: ['.ytp-pause-overlay', '.ytp-pause-overlay-container']
    },
    {
      id: 'playerHideAutoplay', group: 'player',
      label: 'Hide the autoplay switch',
      hide: ['.ytp-autonav-toggle', '.ytp-button[data-tooltip-target-id="ytp-autonav-toggle-button"]']
    },
    {
      id: 'playerHideNext', group: 'player',
      label: 'Hide the next button',
      hide: ['.ytp-next-button', '.ytp-prev-button']
    },
    {
      id: 'playerHideWatermark', group: 'player',
      label: 'Hide the channel watermark',
      hide: ['.iv-branding', '.annotation.branding']
    },

    // Search and subscriptions
    {
      id: 'searchHideShelves', group: 'search',
      label: 'Search results only',
      hint: 'Drops "People also watched", "For you" and other filler from search.',
      hide: [
        'ytd-search ytd-shelf-renderer',
        'ytd-search ytd-horizontal-card-list-renderer',
        'ytd-search ytd-reel-shelf-renderer',
        'ytd-search grid-shelf-view-model'
      ]
    },
    {
      id: 'searchNoInfinite', group: 'search',
      label: 'Stop infinite scroll in search',
      hide: ['ytd-search ytd-continuation-item-renderer']
    },
    {
      id: 'subsHideRelevant', group: 'search', on: true,
      label: 'Hide "Most relevant" in subscriptions',
      hint: "You subscribed to see what's new, not what an algorithm ranked. Newest first, nothing else.",
      hide: [`${SUBS} ytd-rich-section-renderer:has(ytd-rich-shelf-renderer:not([is-shorts]))`]
    },
    {
      id: 'subsNoInfinite', group: 'search',
      label: 'Stop infinite scroll in subscriptions',
      hide: [`${SUBS} ytd-continuation-item-renderer`]
    },

    // Header and sidebar
    {
      id: 'hideSidebar', group: 'chrome',
      label: 'Hide the left sidebar',
      hint: 'Removes the guide and the menu button, and gives the space back to the page.',
      hide: ['#guide', 'tp-yt-app-drawer#guide', 'ytd-mini-guide-renderer', '#guide-button'],
      css: 'ytd-app ytd-page-manager{margin-left:0!important}'
    },
    {
      id: 'hideGuideChannels', group: 'chrome', on: true,
      label: 'Hide channels in the sidebar',
      hint: "Keeps the Subscriptions link, drops the list of channels and their blue dots under it.",
      hide: [
        'ytd-guide-section-renderer ytd-guide-entry-renderer:has(a[href^="/@"],a[href^="/channel/"],a[href^="/c/"],a[href^="/user/"])',
        'ytd-guide-section-renderer:has(ytd-guide-entry-renderer a:is([href^="/@"],[href^="/channel/"])) ytd-guide-collapsible-entry-renderer'
      ]
    },
    {
      id: 'hideGuideExplore', group: 'chrome',
      label: 'Hide Explore in the sidebar',
      hide: ['ytd-guide-section-renderer:has(a[href^="/gaming"],a[href*="/feed/trending"],a[href^="/feed/storefront"])']
    },
    {
      id: 'hideGuideMore', group: 'chrome',
      label: 'Hide "More from YouTube"',
      hide: ['ytd-guide-section-renderer:has(a[href*="youtubekids.com"],a[href*="music.youtube.com"],a[href*="/premium"])']
    },
    {
      id: 'hideGuideFooter', group: 'chrome',
      label: 'Hide the sidebar footer',
      hide: ['ytd-guide-renderer #footer']
    },
    {
      id: 'hideNotifications', group: 'chrome',
      label: 'Hide the notification bell',
      hint: "A red badge is a summons. You don't have to answer it.",
      hide: ['ytd-notification-topbar-button-renderer']
    },
    {
      id: 'hideCreate', group: 'chrome',
      label: 'Hide the Create button',
      hide: ['ytd-masthead #buttons ytd-button-renderer:has(a[href*="upload"])', 'ytd-masthead #buttons ytd-topbar-menu-button-renderer:has([aria-label="Create"])', 'ytd-masthead #buttons ytd-button-renderer:has([aria-label="Create"])']
    },
    {
      id: 'hideVoiceSearch', group: 'chrome',
      label: 'Hide voice search',
      hide: ['#voice-search-button']
    },
    {
      id: 'hideLogo', group: 'chrome',
      label: 'Hide the YouTube logo',
      hint: 'One less shortcut back to the homepage.',
      hide: ['ytd-masthead #logo', 'ytd-topbar-logo-renderer']
    }
  ];

  const DEFAULTS = { enabled: true };
  for (const s of SETTINGS) DEFAULTS[s.id] = s.type === 'select' ? s.value : !!s.on;

  function buildCSS(state) {
    if (!state || !state.enabled) return '';
    let out = '';
    for (const s of SETTINGS) {
      if (!state[s.id] || s.type === 'select') continue;
      if (s.hide) out += s.hide.join(',') + '{display:none!important}';
      if (s.css) out += s.css;
    }
    return out;
  }

  const api = { GROUPS, SETTINGS, DEFAULTS, buildCSS, STORAGE_KEY: 'settings' };
  globalThis.BLINDERS = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
