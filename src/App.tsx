import { useEffect, useRef, useState } from 'react';
import {
  ARCHIVE_DATA,
  ArchiveCategory,
  PROJECTS,
} from './data/portfolioData';
import {
  initPortfolioEngine,
  PortfolioEngineHandle,
} from './lib/webglScenes';

type ModalState =
  | { type: 'closed' }
  | { type: 'project'; index: number }
  | { type: 'archive' };

export default function App() {
  const engineRef = useRef<PortfolioEngineHandle | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'closed' });
  const [archiveTab, setArchiveTab] = useState<ArchiveCategory>('videos');
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add('locked');
    document.body.classList.add('locked');

    const engine = initPortfolioEngine({
      onOpenProject: (idx) => {
        setModal({ type: 'project', index: idx });
        engineRef.current?.stopScroll();
      },
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModal({ type: 'closed' });
        engineRef.current?.startScroll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const closeModal = () => {
    setModal({ type: 'closed' });
    engineRef.current?.startScroll();
  };

  const openArchive = () => {
    setArchiveTab('videos');
    setModal({ type: 'archive' });
    engineRef.current?.stopScroll();
  };

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('shahjad.hc@gmail.com').catch(() => {});
      setToastVisible(true);
      window.setTimeout(() => setToastVisible(false), 2200);
    }
  };

  const activeProject =
    modal.type === 'project' ? PROJECTS[modal.index] : null;

  return (
    <>
      {/* Single Shared Persistent Starfield (Hero cutouts + Section 2 Tunnel) */}
      <canvas id="shared-starfield" />

      {/* Persistent Bioluminescent 3D Jellyfish */}
      <canvas id="jellyfish-canvas" />

      {/* Minimal Fixed Header */}
      <header className="site-header" id="siteHeader">
        <a
          href="#hero"
          id="brandTopLink"
          onClick={(e) => {
            e.preventDefault();
            engineRef.current?.scrollTo(0);
          }}
        >
          Shahjad Choudhury
        </a>
        <nav className="header-nav">
          <a
            href="#projects-tunnel"
            id="navProjects"
            onClick={(e) => {
              e.preventDefault();
              engineRef.current?.scrollTo('#projects-tunnel');
            }}
          >
            Projects
          </a>
          <a
            href="#contact"
            id="navContact"
            onClick={(e) => {
              e.preventDefault();
              engineRef.current?.scrollTo('#contact');
            }}
          >
            Contact
          </a>
        </nav>
      </header>

      {/* Subtle Custom Cursor Dot */}
      <div id="cursor-dot" />

      {/* Preloader (5-Stage Continuous Morph, ~5.5s) */}
      <div id="preloader">
        <canvas id="preloader-canvas" />
        <div id="preloader-pct">0%</div>
      </div>
      <div id="preloader-greeting">Hi</div>

      {/* SECTION 1: PINNED HERO + REVERSIBLE SCROLL METABALL FLOOD */}
      <div id="hero-track">
        <section id="hero">
          <canvas id="hero-webgl" />

          <div className="hero-bottom-left">
            <div className="hero-greeting" id="heroGreeting">
              नमस्ते
            </div>
            <div className="hero-pitch">
              I turn financial data, strategy, and
              <br />
              short-form content into measurable growth.
            </div>
          </div>
          <a
            href="#projects-tunnel"
            className="hero-scroll"
            id="heroScrollBtn"
            onClick={(e) => {
              e.preventDefault();
              engineRef.current?.scrollTo('#projects-tunnel');
            }}
          >
            Scroll
          </a>
        </section>
      </div>

      {/* SECTION 2: 3D STARFIELD & Z-AXIS PROJECT TUNNEL */}
      <section id="projects-tunnel">
        <div className="tunnel-sticky">
          <canvas id="tunnel-webgl" />
          <div className="tunnel-hud">
            <div className="tunnel-title-wrap" id="tunnelHudClick">
              <div className="tunnel-title" id="tunnelTitle">
                FinAtlas
              </div>
              <div className="tunnel-sub" id="tunnelSub">
                Corporate finance &amp; DCF equity toolkit, try it here
              </div>
            </div>
            <div className="tunnel-counter" id="tunnelCounter">
              1 of 4. Click to open.
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: OTHER PROJECTS BANNER CARD */}
      <section id="other-projects">
        <div className="other-card" id="openArchiveCard" onClick={openArchive}>
          <div className="other-left">
            <h2>Other projects</h2>
            <p>27 videos, case decks &amp; reports on Drive</p>
          </div>
          <div className="fan-stack" aria-hidden="true">
            <div className="fan-mini">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="1.6"
              >
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
              <span>Reels · 22</span>
            </div>
            <div className="fan-mini">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="1.6"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>Decks · 2</span>
            </div>
            <div className="fan-mini">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="1.6"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="16" y2="13" />
                <line x1="8" y1="17" x2="14" y2="17" />
              </svg>
              <span>Reports · 3</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: EDITORIAL IMPACT STATEMENT & FEATURED EXPERIENCE */}
      <section id="featured-experience">
        <h2 className="impact-headline">
          I helped train AI robots with
          <br />
          36,000+ real-world recordings
          <br />
          at HumanBit.
        </h2>
        <div className="hairline" />
        <div className="exp-two-col">
          <div>
            <div className="exp-role-title">
              Operations Intern · Embodied AI &amp; Robotics
            </div>
            <div className="exp-company">HumanBit</div>
            <div className="exp-dates">Dec 2026 to Present</div>
          </div>
          <div className="exp-paragraphs">
            <p>
              Helping power next-generation embodied AI from the ground up—driving
              high-throughput robotic teleoperation and structured demonstration
              pipelines across 36,000+ real-world training recordings built to
              teach autonomous machines physical dexterity, spatial judgment, and
              repeatable task execution.
            </p>
            <p>
              Own execution quality end to end on the ops floor: running precision
              remote-control robot tasks, auditing trajectory accuracy and dataset
              consistency across edge cases, partnering with technical teams to
              squash operational bottlenecks in real time, and maintaining clean
              collection telemetry so every single recording strengthens model
              generalization at scale.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 5: 3D KINETIC CYLINDRICAL "CERTIFICATES" & RECOGNITION */}
      <section id="certificates">
        <div className="cert-header">
          <h2>Certificates</h2>
        </div>
        <div className="cert-scene-wrap">
          <div className="cert-sticky">
            <canvas id="cert-webgl" />
          </div>
        </div>
        <div className="cert-directory-wrap">
          <div className="cert-directory-divider" />
          <div className="cert-directory">
            <div className="cert-dir-item">
              <h3>Google Data Analytics Professional Certificate</h3>
              <p>Coursera (In-Progress)</p>
            </div>
            <div className="cert-dir-item">
              <h3>BGCC Case Consilium Finalist</h3>
              <p>BITS Pilani Goa · Top 10 / 5,800+</p>
            </div>
            <div className="cert-dir-item">
              <h3>Youth Parliament — 2nd Best Speaker</h3>
              <p>Ministry of Parliamentary Affairs (Zonal &amp; Regional)</p>
            </div>
            <div className="cert-dir-item">
              <h3>Viksit Bharat Youth Parliament Draft</h3>
              <p>One Nation, One Election Paper</p>
            </div>
            <div className="cert-dir-item">
              <h3>Saarang Cultural Team — 2nd Place</h3>
              <p>IIT Madras · 10+ Institutions Nationwide</p>
            </div>
            <div className="cert-dir-item">
              <h3>Agni Raksha Field Research Recognition</h3>
              <p>United Way Bengaluru · Human ROI</p>
            </div>
            <div className="cert-dir-item">
              <h3>Deloitte Impact Day Logistics Lead</h3>
              <p>United Way Bengaluru · 50+ Volunteers</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: VENTURES & WORK | LEADERSHIP & AWARDS */}
      <section className="dark-split-section">
        <div className="two-col-grid">
          <div>
            <h2 className="col-title">Ventures &amp; Work</h2>

            <div className="entry-block">
              <div className="entry-title underlined">
                <span className="u-text">United Way Bengaluru</span>{' '}
                <span
                  style={{
                    fontWeight: 400,
                    color: '#71717A',
                    textDecoration: 'none',
                    fontSize: '13px',
                  }}
                >
                  (Nov 2025 – Jan 2026)
                </span>
              </div>
              <p className="entry-body">
                Data Analysis &amp; Impact Assessment Intern; digitized{' '}
                <u>500+ legacy records</u> with AI/OCR (60% faster retrieval) and
                led logistics for 50+ Deloitte Impact Day volunteers producing
                26,000 eco-friendly bags &amp; 10,000 seed balls in one day.
              </p>
            </div>

            <div className="entry-block">
              <div className="entry-title underlined">
                <span className="u-text">JotDown (ig: jotdown.india)</span>{' '}
                <span
                  style={{
                    fontWeight: 400,
                    color: '#71717A',
                    textDecoration: 'none',
                    fontSize: '13px',
                  }}
                >
                  (Apr 2024 – May 2025)
                </span>
              </div>
              <p className="entry-body">
                Co-Founder &amp; Operations Head of a student-run creative
                services platform serving <u>50+ clients</u>; managed Shopify
                setup, Notion dashboards, partner coordination, and social
                content pipelines.
              </p>
            </div>

            <div className="entry-block">
              <div className="entry-title underlined">
                <span className="u-text">Freelance Content Creator</span>{' '}
                <span
                  style={{
                    fontWeight: 400,
                    color: '#71717A',
                    textDecoration: 'none',
                    fontSize: '13px',
                  }}
                >
                  (Jul 2025 – Present)
                </span>
              </div>
              <p className="entry-body">
                End-to-end Meta ads, social-first video reels, and SEO/GEO
                website support for brands like Teaquilla (CHRIST &amp; ISB
                alum-built), driving <u>1 lakh+ reach</u>.
              </p>
            </div>

            <div className="entry-block">
              <div className="entry-title underlined">
                <a
                  href="https://drive.google.com/file/d/1dchuTgwLOE581d_1JET6OileyCUYLpjk/view?usp=drivesdk"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Agni Raksha Impact Stories
                </a>
              </div>
              <p className="entry-body">
                Mixed-methods field research report capturing rehabilitation
                stories and Human ROI across <u>100+ beneficiaries</u> for
                United Way Bengaluru.
              </p>
            </div>
          </div>

          <div>
            <h2 className="col-title">Leadership &amp; Awards</h2>

            <div className="entry-block">
              <div className="entry-title">BGCC Case Consilium Finalist</div>
              <p className="entry-sub-muted">
                BITS Pilani Goa · Top 10 among 5,800+ participants (EP Kamat
                Biocomposites &amp; FanCode)
              </p>
            </div>

            <div className="entry-block">
              <div className="entry-title">
                Youth Parliament — 2nd Best Speaker (Zonal &amp; Regional)
              </div>
              <p className="entry-sub-muted">
                Ministry of Parliamentary Affairs · Led Opposition Calling
                Attention Motion; invited to Parliament, New Delhi
              </p>
            </div>

            <div className="entry-block">
              <div className="entry-title">
                SWO University Cultural Team (Literature)
              </div>
              <p className="entry-sub-muted">
                CHRIST University (Aug 2025 – Aug 2026) · Won JAM &amp; literary
                events at Saarang, IIT Madras; 2nd overall among 10+
                institutions
              </p>
            </div>

            <div className="entry-block">
              <div className="entry-title">
                Office of Alumni Engagement — Media &amp; Marketing
              </div>
              <p className="entry-sub-muted">
                CHRIST University (Jul 2025 – Jan 2026) · Communications &amp;
                coordination across 3+ events engaging 500+ alumni
              </p>
            </div>

            <div className="entry-block">
              <div className="entry-title">
                Team Snappers — Video Editor &amp; Social Media
              </div>
              <p className="entry-sub-muted">
                School of Business &amp; Mgt. (Jul 2025 – Jan 2026) · Screened
                to 1,000+ live students (Vistas, Esprit) with ~100k+ monthly
                views
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: SKILLS & EDUCATION */}
      <section className="dark-split-section tight-top">
        <div className="two-col-grid">
          <div>
            <h2 className="col-title">Skills</h2>

            <div className="skill-row">
              <div className="skill-label">Finance &amp; Modelling</div>
              <div className="skill-list">
                Equity Research, Financial Modelling, DCF Valuation, Monte Carlo
                Simulation, Excel Macros
              </div>
            </div>

            <div className="skill-row">
              <div className="skill-label">Analytics &amp; Tools</div>
              <div className="skill-list">
                Python (Pandas, NumPy, Matplotlib, Streamlit), MS Excel (Pivot
                Tables, VLOOKUP, XLOOKUP), MySQL, Power BI, Tableau, yfinance
              </div>
            </div>

            <div className="skill-row">
              <div className="skill-label">Creative &amp; Growth</div>
              <div className="skill-list">
                Meta Ads, SEO &amp; GEO, Content Creation, After Effects,
                Premiere Pro, CapCut, Wondershare Filmora, Canva, Advanced AI
                Tools (Claude Artifacts)
              </div>
            </div>

            <div className="skill-row">
              <div className="skill-label">Operations &amp; Strategy</div>
              <div className="skill-list">
                Robotic Teleoperation &amp; Embodied AI Data Ops, Data Quality
                Auditing, Record Digitization (AI/OCR), Field Research, Impact
                Assessment, Documentation &amp; Reporting, Notion, Shopify,
                Stakeholder &amp; Logistics Coordination
              </div>
            </div>

            <div className="skill-row">
              <div className="skill-label">Languages</div>
              <div className="skill-list">English, Hindi, Bengali</div>
            </div>
          </div>

          <div>
            <h2 className="col-title">Education</h2>

            <div className="edu-block">
              <div className="edu-degree">BBA (Hons), 2025 to 2028</div>
              <div className="edu-meta">
                CHRIST University, Bangalore - Central Campus · GPA: 3.6/4
              </div>
            </div>

            <div className="edu-block">
              <div className="edu-degree">
                Class XII (CBSE) — Commerce, 2024 to 2025
              </div>
              <div className="edu-meta">
                KV SVN No. 2, Visakhapatnam · 94% · Co-Curriculars &amp;
                Cultural Captain
              </div>
            </div>

            <div className="edu-block">
              <div className="edu-degree">Class X (CBSE), 2022 to 2023</div>
              <div className="edu-meta">
                KV Picket, Secunderabad · 86% · Class Representative
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: CONTACT & OVERSIZED WORDMARK FOOTER */}
      <footer id="contact">
        <h2 className="contact-cta">Bring me a growth problem.</h2>
        <div className="contact-email-wrap">
          <a
            href="mailto:shahjad.hc@gmail.com"
            className="contact-email"
            id="copyEmailLink"
            onClick={handleCopyEmail}
          >
            shahjad.hc@gmail.com
          </a>
          <div className="contact-subline">
            +91 9741090857 · Bengaluru, Karnataka, India
          </div>
        </div>

        <div className="contact-divider" />

        <div className="contact-three-col">
          <div className="contact-col">
            <h3>Hiring</h3>
            <p>
              Finance, strategy, operations, and growth-marketing internships or
              remote analyst roles.
            </p>
          </div>
          <div className="contact-col">
            <h3>A brand to grow</h3>
            <p>
              End-to-end Meta ad campaigns, SEO/GEO copy, and short-form video
              reels built for reach and conversion.
            </p>
          </div>
          <div className="contact-col">
            <h3>Work archive</h3>
            <p>
              My{' '}
              <a
                href="https://drive.google.com/drive/folders/1oIKsIpr1C5liNs7LIcerTV-UzRWd9IIv"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Drive portfolio
              </a>{' '}
              holds 22 video edits, 2 case decks, and impact reports.
            </p>
          </div>
        </div>

        <div className="pill-row">
          <div className="pill-group">
            <a
              href="https://www.linkedin.com/in/shahjad-hc"
              target="_blank"
              rel="noopener noreferrer"
              className="outline-pill"
            >
              LinkedIn
            </a>
            <a
              href="https://drive.google.com/drive/folders/1oIKsIpr1C5liNs7LIcerTV-UzRWd9IIv"
              target="_blank"
              rel="noopener noreferrer"
              className="outline-pill"
            >
              Drive Portfolio
            </a>
            <a
              href="[YOUR_GITHUB_URL]"
              target="_blank"
              rel="noopener noreferrer"
              className="outline-pill"
            >
              GitHub
            </a>
            <a
              href="/assets/aistudio/Shahjad_Resume_CPCG_in_mkt_format_v2_9bb2c68d.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="outline-pill"
            >
              Resume, PDF
            </a>
          </div>
          <button
            type="button"
            className="outline-pill"
            id="backToTopBtn"
            onClick={() => engineRef.current?.scrollTo(0)}
          >
            ↑ Back to top
          </button>
        </div>

        <div className="footer-wordmark-wrap" aria-hidden="true">
          <div className="footer-wordmark" id="footerWordmark">
            shahjad
          </div>
        </div>
      </footer>

      {/* MODAL OVERLAY */}
      <div
        className={`modal-overlay${modal.type !== 'closed' ? ' open' : ''}`}
        id="modalOverlay"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div className="modal-panel" id="modalPanel">
          <button
            type="button"
            className="modal-close-btn"
            id="modalCloseBtn"
            onClick={closeModal}
          >
            Close ✕
          </button>

          {activeProject && (
            <div>
              <div className="modal-kicker">{activeProject.kicker}</div>
              <h2 className="modal-title">{activeProject.title}</h2>
              {activeProject.previews && activeProject.previews.length > 0 && (
                <div
                  className={`modal-previews${
                    activeProject.previews.length === 1 ? ' single' : ''
                  }`}
                >
                  {activeProject.previews.map((p) => (
                    <a
                      key={p.src}
                      href={p.src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="modal-preview-card"
                    >
                      <img src={p.src} alt={p.alt} loading="lazy" />
                      {p.caption && (
                        <span className="modal-preview-caption">{p.caption}</span>
                      )}
                    </a>
                  ))}
                </div>
              )}
              {activeProject.videos && activeProject.videos.length > 0 && (
                <div className="modal-videos">
                  {activeProject.videos.map((v) => (
                    <div key={v.src} className="modal-video-card">
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        poster={v.poster}
                        src={v.src}
                      />
                      <div className="modal-video-meta">
                        <strong>{v.title}</strong>
                        <span>{v.meta}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="modal-desc">{activeProject.desc}</p>
              <div className="modal-metrics">
                {activeProject.metrics.map((m) => (
                  <div key={m.k} className="modal-metric-box">
                    <span>{m.k}</span>
                    <strong>{m.v}</strong>
                  </div>
                ))}
              </div>
              <div className="modal-actions">
                {activeProject.links.map((l) => (
                  <a
                    key={l.label}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="outline-pill"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </div>
          )}

          {modal.type === 'archive' && (
            <div>
              <div className="modal-kicker">
                Google Drive Portfolio Archive · 27 Files
              </div>
              <h2 className="modal-title">Other projects &amp; media</h2>
              <div className="archive-tabs">
                <button
                  type="button"
                  className={`archive-tab${archiveTab === 'videos' ? ' active' : ''}`}
                  onClick={() => setArchiveTab('videos')}
                >
                  Video Portfolio · 22
                </button>
                <button
                  type="button"
                  className={`archive-tab${archiveTab === 'decks' ? ' active' : ''}`}
                  onClick={() => setArchiveTab('decks')}
                >
                  Case Decks · 2
                </button>
                <button
                  type="button"
                  className={`archive-tab${archiveTab === 'reports' ? ' active' : ''}`}
                  onClick={() => setArchiveTab('reports')}
                >
                  Reports &amp; Scripts · 3
                </button>
              </div>
              <div className="archive-list" id="archiveListContainer">
                {ARCHIVE_DATA[archiveTab].map(([name, url]) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="archive-item"
                  >
                    <span>{name}</span>
                    <span className="ext">
                      {url.startsWith('/assets/')
                        ? url.endsWith('.mp4')
                          ? 'Play Video ↗'
                          : 'Open PDF ↗'
                        : 'Open on Drive ↗'}
                    </span>
                  </a>
                ))}
              </div>
              <div className="modal-actions">
                <a
                  href="https://drive.google.com/drive/folders/1oIKsIpr1C5liNs7LIcerTV-UzRWd9IIv"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="outline-pill"
                >
                  Open Full Drive Root Folder ↗
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <div id="toast" className={toastVisible ? 'show' : ''}>
        Email copied to clipboard
      </div>
    </>
  );
}
