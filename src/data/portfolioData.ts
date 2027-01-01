export interface ProjectMetric {
  k: string;
  v: string;
}

export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectPreview {
  src: string;
  alt: string;
  caption?: string;
}

export interface ProjectVideo {
  src: string;
  poster: string;
  title: string;
  meta: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  sub: string;
  counter: string;
  kicker: string;
  desc: string;
  metrics: ProjectMetric[];
  links: ProjectLink[];
  previews?: ProjectPreview[];
  videos?: ProjectVideo[];
}

export type ArchiveCategory = 'videos' | 'decks' | 'reports';

export const PROJECTS: ProjectItem[] = [
  {
    id: 'finatlas',
    title: 'FinAtlas',
    sub: 'Corporate finance & DCF equity toolkit, try it here',
    counter: '1 of 4. Click to open.',
    kicker: 'Corporate Finance & Python Engineering',
    desc: 'Python, Streamlit, Pandas, NumPy, Matplotlib & yfinance interactive dashboard featuring Yahoo Finance live ratio analysis, indexed historical share-price performance (e.g., RELIANCE.NS vs TCS.NS), volatility and max-drawdown telemetry, peer benchmarking, and a DCF valuation model incorporating WACC, terminal value, and sensitivity analysis for intrinsic enterprise value.',
    metrics: [
      { k: 'Stack', v: 'Python · Streamlit' },
      { k: 'Data Feed', v: 'Live yfinance' },
      { k: 'Modules', v: 'Perf · Ratios · DCF' },
    ],
    previews: [
      {
        src: '/assets/projects/finatlas_app.png',
        alt: 'FinAtlas interactive Streamlit dashboard comparing RELIANCE.NS and TCS.NS 5-year indexed share-price performance',
        caption: 'Live App — Share-price performance, volatility, drawdown & DCF valuation tabs',
      },
    ],
    links: [
      { label: 'Live App ↗', url: '[FINATLAS_LIVE_URL]' },
      { label: 'GitHub Repo ↗', url: '[FINATLAS_GITHUB_URL]' },
    ],
  },
  {
    id: 'epbl',
    title: 'EPBL Strategy Deck',
    sub: 'BGCC Finalist (Top 10 / 5,800+), open deck',
    counter: '2 of 4. Click to open.',
    kicker: 'BGCC Case Consilium · BITS Pilani Goa',
    desc: 'Case Consilium strategy deck solving EP Kamat Biocomposites’ cash-cycle bottleneck (₹11.7 Cr FY26 revenue, ₹12.0 Cr net worth, 316.83 debtor days) by pivoting from slow institutional receivables to compelled private buyers—mid-size residential developers, coastal hospitality, and campuses—backed by a ₹195.5 Cr SAM, 10,000-run Monte Carlo SOM model (P50: ₹9.05 Cr), and staged portfolio expansion (Electrocoagulation 83/100, IoT 80/100, Cold Plasma-Ozone 77/100).',
    metrics: [
      { k: 'Placement', v: 'Top 10 / 5,800+' },
      { k: 'Market Growth', v: '+71% to ₹25,000 Cr' },
      { k: 'Y3 SOM (P50)', v: '₹9.05 Cr (10k Sim)' },
    ],
    previews: [
      {
        src: '/assets/projects/epbl_cover.png',
        alt: 'EPBL Case Consilium 2026 deck cover slide',
        caption: 'Slide 1 — Case Consilium 2026 · BGCC',
      },
      {
        src: '/assets/projects/epbl_exec.png',
        alt: 'EPBL Executive Summary slide detailing slow institutional cash cycles and market trajectory',
        caption: 'Slide 2 — Cash-cycle problem & FY26 baseline',
      },
    ],
    links: [
      {
        label: 'Open Full Deck (PDF) ↗',
        url: '/assets/aistudio/EPBL_CASE_CONSILIUM_91fd55de.pdf',
      },
      {
        label: 'Open on Drive ↗',
        url: 'https://drive.google.com/file/d/1Ky1W4VF6XdMFPtkFvOPO9jqKrSkOCfQe/view?usp=drivesdk',
      },
    ],
  },
  {
    id: 'fancode',
    title: 'FanCode ATP Growth',
    sub: '240M-user sports monetization deck, open deck',
    counter: '3 of 4. Click to open.',
    kicker: 'BGCC Case Consilium · Growth & Monetization',
    desc: 'Case Consilium growth engine converting episodic ATP viewership across FanCode’s 240M registered users into recurring ₹399 Season Pass holders via a WHO × WHERE × WHEN × HOW framework, 5 sports-psychology personas, high-propensity city clusters (Delhi, Mumbai, Bengaluru, Chennai), India-friendly marquee windows (+50% Masters uplift), a ₹25 Cr ring-fenced acquisition pool, n=113 primary research, and a 100k-cohort Markov-chain retention model.',
    metrics: [
      { k: 'Marquee Uplift', v: '+50% Masters IST' },
      { k: 'Unit Economics', v: '5.72× LTV : CAC' },
      { k: 'Season Pass', v: '₹29 → ₹399 Tier' },
    ],
    previews: [
      {
        src: '/assets/projects/fancode_cover.png',
        alt: 'FanCode Case Consilium 2026 deck cover slide',
        caption: 'Slide 1 — Case Consilium FanCode 2026',
      },
      {
        src: '/assets/projects/fancode_exec.png',
        alt: 'FanCode Executive Summary slide with 240M users, +50% uplift, and unit economics',
        caption: 'Slide 2 — Executive Summary & growth levers',
      },
    ],
    links: [
      {
        label: 'Open Full Deck (PDF) ↗',
        url: '/assets/aistudio/FANCODE_FINAL_5b32ec90.pdf',
      },
      {
        label: 'Open on Drive ↗',
        url: 'https://drive.google.com/file/d/1C0Oxfd7il8PMZTBw6FEbLbgkxDCLV56C/view?usp=drivesdk',
      },
    ],
  },
  {
    id: 'teaquilla',
    title: 'Teaquilla & Brand Reels',
    sub: 'Meta ads & short-form video, watch reels',
    counter: '4 of 4. Click to open.',
    kicker: 'Performance Content, Meta Ads & SEO/GEO',
    desc: 'End-to-end Meta ad creatives, social-first short-form reels, and SEO/GEO support for consumer brands including Teaquilla (founded by a CHRIST University & ISB alumnus), helping reach 1 lakh+ customers, alongside commercial edits and flagship campus event films.',
    metrics: [
      { k: 'Brand Reach', v: '1,00,000+ Customers' },
      { k: 'Portfolio Size', v: '22 Video Edits' },
      { k: 'Channels', v: 'Meta Ads · SEO/GEO' },
    ],
    videos: [
      {
        src: '/assets/aistudio/Teaquilla_influencer_vid_1_draft_6-1_386ff542.mp4',
        poster: '/assets/projects/reel_influencer.jpg',
        title: 'Teaquilla Influencer',
        meta: 'Dr. Stuti · Brewtiful Me · 0:54',
      },
      {
        src: '/assets/aistudio/Combined_vid_final_draft_5_e94dd17e.mp4',
        poster: '/assets/projects/reel_combined.jpg',
        title: '1 Lakh+ Brand Montage',
        meta: 'Performance Ad Cut · 0:31',
      },
      {
        src: '/assets/aistudio/Teaquila_podcast_vid_2_final_draft_1_e3ae9091.mp4',
        poster: '/assets/projects/reel_podcast.jpg',
        title: 'Teaquilla Podcast Cut',
        meta: 'Immunity Blend Story · 0:37',
      },
    ],
    links: [
      {
        label: 'Full Video Portfolio (22 Edits) ↗',
        url: 'https://drive.google.com/drive/folders/11av7jT-SaBrOlXBik0KDhxypbbuhpdOC',
      },
      {
        label: 'Open Influencer Reel on Drive ↗',
        url: 'https://drive.google.com/file/d/1sfW91te4CZJYoSdnG5B3EuGS3rHvsVNA/view?usp=drivesdk',
      },
    ],
  },
];

export const ARCHIVE_DATA: Record<ArchiveCategory, [string, string][]> = {
  videos: [
    ['Teaquilla influencer vid 1 draft 6-1.mp4', '/assets/aistudio/Teaquilla_influencer_vid_1_draft_6-1_386ff542.mp4'],
    ['Teaquilla podcast vid 2 final draft 1.mp4', '/assets/aistudio/Teaquila_podcast_vid_2_final_draft_1_e3ae9091.mp4'],
    ['teaquila mothers day draft 2.mp4', 'https://drive.google.com/file/d/1nmRfuuH7mrYXFdNvZKHDgql-lhHFxa2w/view?usp=drivesdk'],
    ['richu rolls commercial draft 5.mp4', 'https://drive.google.com/file/d/1_PbgJepUv9Pm58-TjyATs7PhkpY5QKhY/view?usp=drivesdk'],
    ['richu rolls animated poster 10s.mp4', 'https://drive.google.com/file/d/1Zx3v2Y3R9kNE-ggpUUSKzw5SUJRUX4xk/view?usp=drivesdk'],
    ['Esprit Recap.mp4', 'https://drive.google.com/file/d/1sMAS75_TuG01vAnZYrR6CTpW6-VtbJXa/view?usp=drivesdk'],
    ['Esprit theme reveal.mp4', 'https://drive.google.com/file/d/1c3b5fDo3Z1QrqaFubCIH_VLmutMRWWIx/view?usp=drivesdk'],
    ['what is vistas.mp4', 'https://drive.google.com/file/d/1a6Mp32nVdTJ0FhV4lFkU324_dRLjosPV/view?usp=drivesdk'],
    ['Alumni after movie.mp4', 'https://drive.google.com/file/d/1JEEib_wYNGZ6wKtxKune-Na9na2_sM3N/view?usp=drivesdk'],
    ['STARTOSPHERE DAY 2 recap.mp4', 'https://drive.google.com/file/d/1rwaIOwgD0vUABoXqwvGS-UD-d0E8YxJp/view?usp=drivesdk'],
    ['chapters OAE Final draft 2.mp4', 'https://drive.google.com/file/d/1iEHr-b5KIfSohcgjaRtCAL7V4elyNSLP/view?usp=drivesdk'],
    ['OAE capcut recap.mp4', 'https://drive.google.com/file/d/1CBgydJl2ZR14zWfa4QEUXuxYeQxvmI6m/view?usp=drivesdk'],
    ['OAE REEL 1.mp4', 'https://drive.google.com/file/d/1KyaNwRETbwj88vT_4UuO_JXhYvV9vU-R/view?usp=drivesdk'],
    ['OAE REEL 2.mp4', 'https://drive.google.com/file/d/1DfEgEVLG-Lvp2VP1hwa5vpxFXVUHWzE3/view?usp=drivesdk'],
    ['oae rocket vid 1.mp4', 'https://drive.google.com/file/d/1aw6TjJc8QzXzgvOWajK6tkj1cYJ6ndjY/view?usp=drivesdk'],
    ['VW week recap darapan.mp4', 'https://drive.google.com/file/d/1eN-rXrGTNs8JBYyPQF8s9CITJhcg5eSJ/view?usp=drivesdk'],
    ['VW darpan vid.mp4', 'https://drive.google.com/file/d/1C6209WoGrVOcvWCvNYY83yTGh_zV4Sai/view?usp=drivesdk'],
    ['blossoms register now.mp4', 'https://drive.google.com/file/d/1yySpWNnXPQ6RTzEToFcYhbGCUAvtspn5/view?usp=drivesdk'],
    ['my 2 weeks in christ.mp4', 'https://drive.google.com/file/d/1KZoODyrJ4m6a5IMFegPBsCt-dLFc8R5R/view?usp=drivesdk'],
    ['Combined vid final draft 5.mp4', '/assets/aistudio/Combined_vid_final_draft_5_e94dd17e.mp4'],
    ['burito ahh vid draft 1.mp4', 'https://drive.google.com/file/d/165aF5s_ISmwvWIxZXFutL-iJdxjQUM-K/view?usp=drivesdk'],
    ['VID_20261024_013303_188_bsl.mp4', 'https://drive.google.com/file/d/10kuITE7ZLA0BcjKhLKluDPc4_Wvj8djO/view?usp=drivesdk'],
  ],
  decks: [
    ['EPBL CASE CONSILIUM.pdf', '/assets/aistudio/EPBL_CASE_CONSILIUM_91fd55de.pdf'],
    ['FANCODE FINAL.pdf', '/assets/aistudio/FANCODE_FINAL_5b32ec90.pdf'],
  ],
  reports: [
    ['MAIN IMPACT STORIES- SHAHJAD, SWANAND, RAJESH.pdf', 'https://drive.google.com/file/d/1dchuTgwLOE581d_1JET6OileyCUYLpjk/view?usp=drivesdk'],
    ['VBYP SHAHJAD draft 7.pdf', 'https://drive.google.com/file/d/1ATSH0LpVhB1QUqVPPIjQJ6_N7LhYrzqh/view?usp=drivesdk'],
    ['youth parliament final.docx', 'https://drive.google.com/file/d/1PR7z80ACozlXtW_eqF9AlXA6T_WjIVo7/view?usp=drivesdk'],
  ],
};
