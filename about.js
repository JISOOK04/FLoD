import '../styles/about.css';
import { getBrandLogoUrl } from '../utils/constants.js';
import { escapeHtml } from '../utils/dom.js';

const ABOUT_SEO = {
  title: 'About FLoD — Flow your ideas, FLoD.',
  description:
    'FLoD(Flow + Design)는 흩어진 아이디어, 레퍼런스 탐색, 컬러 추출, 창작물 아카이빙과 커뮤니티를 하나의 자연스러운 흐름으로 연결하는 크리에이티브 디자인 워크스페이스입니다.',
  canonicalPath: '/FLoD/about/',
};

let activeAboutCleanup = null;

function resolveCanonicalAboutUrl() {
  const origin = window.location.origin;
  if (origin && origin !== 'null' && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
    const base = (import.meta.env.BASE_URL || '/FLoD/').replace(/\/+$/, '');
    const prefix = base.startsWith('/') ? base : `/${base}`;
    return `${origin}${prefix}/about/`;
  }
  return `https://jisook04.github.io${ABOUT_SEO.canonicalPath}`;
}

function applyAboutSeoMeta() {
  const descEl = document.querySelector('meta[name="description"]');
  const previousDescription = descEl ? descEl.getAttribute('content') : '';

  document.title = ABOUT_SEO.title;
  if (descEl) {
    descEl.setAttribute('content', ABOUT_SEO.description);
  }

  const canonicalUrl = resolveCanonicalAboutUrl();
  const injectedNodes = [];

  function injectHeadTag(tagName, attrs) {
    const el = document.createElement(tagName);
    el.setAttribute('data-about-seo', 'true');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
    injectedNodes.push(el);
  }

  // Remove any stale about-seo tags first
  document.head.querySelectorAll('[data-about-seo="true"]').forEach((n) => n.remove());

  injectHeadTag('link', { rel: 'canonical', href: canonicalUrl });
  injectHeadTag('meta', { property: 'og:type', content: 'website' });
  injectHeadTag('meta', { property: 'og:site_name', content: 'FLoD' });
  injectHeadTag('meta', { property: 'og:locale', content: 'ko_KR' });
  injectHeadTag('meta', { property: 'og:title', content: ABOUT_SEO.title });
  injectHeadTag('meta', { property: 'og:description', content: ABOUT_SEO.description });
  injectHeadTag('meta', { property: 'og:url', content: canonicalUrl });

  return () => {
    injectedNodes.forEach((node) => node.remove());
    if (descEl && previousDescription) {
      descEl.setAttribute('content', previousDescription);
    }
  };
}

function renderAboutLogo({ inverse = false, showTag = false } = {}) {
  const logoUrl = getBrandLogoUrl();
  const content = logoUrl
    ? `<img src="${escapeHtml(logoUrl)}" alt="FLoD 로고" class="about-logo__img" />`
    : `<span>FLoD</span>`;

  return `
    <button
      type="button"
      class="about-logo ${inverse ? 'about-logo--inverse' : ''}"
      data-about-scroll-top="true"
      aria-label="FLoD 브랜드 소개 페이지 최상단으로 이동"
    >
      ${content}
      ${showTag ? `<span class="about-logo__tag">Brand</span>` : ''}
    </button>
  `;
}

export function unmountAboutPage() {
  if (typeof activeAboutCleanup === 'function') {
    activeAboutCleanup();
    activeAboutCleanup = null;
  }
}

export function renderAboutPage(mountRoot) {
  unmountAboutPage();
  const restoreSeo = applyAboutSeoMeta();

  mountRoot.innerHTML = `
    <div class="about-page" id="about-top">
      <!-- Dedicated Brand Top Navigation -->
      <header class="about-topbar">
        <div class="about-container about-topbar__inner">
          ${renderAboutLogo({ showTag: true })}

          <nav class="about-topbar__nav" aria-label="브랜드 소개 섹션 탐색">
            <button type="button" class="about-topbar__link" data-about-jump="#about-philosophy">Philosophy</button>
            <button type="button" class="about-topbar__link" data-about-jump="#about-connect">What We Connect</button>
            <button type="button" class="about-topbar__link" data-about-jump="#about-message">Message</button>
          </nav>

          <div class="about-topbar__actions">
            <a href="#/" class="about-btn about-btn--primary about-btn--sm">
              <span>Start Creating</span>
              <span class="about-btn__arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main-content" tabindex="-1">
        <!-- SECTION 01. HERO -->
        <section class="about-hero" aria-labelledby="about-hero-heading">
          <div class="about-hero__ambient" aria-hidden="true">
            <div class="about-orb about-orb--mint"></div>
            <div class="about-orb about-orb--sky"></div>
          </div>

          <div class="about-container about-hero__grid">
            <div>
              <div class="about-hero__brand">
                <span class="about-eyebrow">
                  <span class="about-eyebrow__dot" aria-hidden="true"></span>
                  Creative Design Workspace
                </span>
              </div>

              <h1 id="about-hero-heading" class="about-hero__title">
                Flow your ideas,<br />
                <span class="about-hero__accent">FLoD.</span>
              </h1>

              <p class="about-hero__lead">
                흩어진 아이디어와 레퍼런스, 컬러와 아카이브가 끊김 없이 이어지는 곳.
                창작의 시작부터 공유까지 하나의 매끄러운 흐름을 경험하세요.
              </p>

              <div class="about-hero__actions">
                <a href="#/" class="about-btn about-btn--primary about-btn--lg">
                  <span>워크스페이스 시작하기</span>
                  <span class="about-btn__arrow" aria-hidden="true">→</span>
                </a>
                <button type="button" class="about-btn about-btn--outline about-btn--lg" data-about-jump="#about-connect">
                  <span>연결된 기능 살펴보기</span>
                </button>
              </div>
            </div>

            <!-- Organic Motion Graphic Object -->
            <div class="about-hero__sculpture" id="about-hero-sculpture" aria-hidden="true">
              <div class="about-sculpture__ring about-sculpture__ring--outer"></div>
              <div class="about-sculpture__ring"></div>
              <div class="about-sculpture__blob"></div>

              <svg class="about-sculpture__svg" viewBox="0 0 360 360" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="aboutFlowGrad" x1="20" y1="40" x2="340" y2="320" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95" />
                    <stop offset="100%" stop-color="#EFF6FF" stop-opacity="0.55" />
                  </linearGradient>
                </defs>
                <path
                  d="M46 196C92 108 164 260 222 162C258 102 296 132 318 164"
                  stroke="url(#aboutFlowGrad)"
                  stroke-width="4"
                  stroke-linecap="round"
                />
                <path
                  d="M64 236C124 156 188 282 254 188C280 150 302 174 316 192"
                  stroke="rgba(255,255,255,0.62)"
                  stroke-width="2"
                  stroke-linecap="round"
                />
                <circle cx="114" cy="166" r="7" fill="#FFFFFF" />
                <circle cx="222" cy="162" r="9" fill="#0B1324" />
                <circle cx="288" cy="144" r="6" fill="#FFFFFF" />
              </svg>

              <div class="about-sculpture__card about-sculpture__card--top">
                <span class="about-sculpture__swatch"></span>
                <span>Flow + Design</span>
              </div>

              <div class="about-sculpture__card about-sculpture__card--bottom">
                <span style="font-family:var(--about-font-mono); color:#0D7A71;">#4FE2D7</span>
                <span>Seamless Palette</span>
              </div>
            </div>
          </div>
        </section>

        <!-- SECTION 02. BRAND PHILOSOPHY -->
        <section id="about-philosophy" class="about-philosophy" aria-labelledby="about-philosophy-heading">
          <div class="about-container">
            <div class="about-philosophy__header about-reveal">
              <span class="about-eyebrow">
                <span class="about-eyebrow__dot" aria-hidden="true"></span>
                01 · Brand Philosophy
              </span>
              <h2 id="about-philosophy-heading" class="about-equation">
                <span>FLoD</span>
                <span style="color:#94A3B8; font-weight:400;">=</span>
                <span class="about-equation__pill">Flow</span>
                <span style="color:#94A3B8; font-weight:400;">+</span>
                <span class="about-equation__pill about-equation__pill--sky">Design</span>
              </h2>
              <p class="about-philosophy__lead">
                디자인 과정에 흩어진 아이디어와 자료, 컬러, 영감을 하나의 자연스러운 흐름으로 연결합니다.
              </p>
            </div>

            <!-- Scattered Objects Converging Motion Stage -->
            <div class="about-flow-stage about-reveal" id="about-convergence-stage" role="img" aria-label="흩어진 아이디어, 레퍼런스, 컬러, 아카이브가 FLoD 하나로 모이는 흐름 다이어그램">
              <svg class="about-flow-stage__svg" viewBox="0 0 960 320" preserveAspectRatio="none" aria-hidden="true">
                <path class="about-flow-path" d="M 130 78 C 280 78, 340 160, 480 160" stroke="#4FE2D7" />
                <path class="about-flow-path" d="M 145 244 C 290 244, 345 160, 480 160" stroke="#85B9FA" />
                <path class="about-flow-path" d="M 830 78 C 680 78, 620 160, 480 160" stroke="#85B9FA" />
                <path class="about-flow-path" d="M 815 244 C 670 244, 615 160, 480 160" stroke="#4FE2D7" />
              </svg>

              <div class="about-flow-node about-flow-node--1">
                <span class="about-flow-node__dot"></span>
                <span>Idea &amp; Keyword</span>
              </div>
              <div class="about-flow-node about-flow-node--2">
                <span class="about-flow-node__dot" style="background:#85B9FA;"></span>
                <span>Visual Reference</span>
              </div>

              <div class="about-flow-core">
                <span class="about-flow-core__title">FLoD</span>
                <span class="about-flow-core__sub">One Flow</span>
              </div>

              <div class="about-flow-node about-flow-node--3">
                <span class="about-flow-node__dot" style="background:#85B9FA;"></span>
                <span>Color Palette</span>
              </div>
              <div class="about-flow-node about-flow-node--4">
                <span class="about-flow-node__dot"></span>
                <span>Archive &amp; Share</span>
              </div>
            </div>

            <div class="about-pillars">
              <article class="about-pillar about-reveal" style="--about-delay: 0ms;">
                <span class="about-pillar__num">01 / SEAMLESS</span>
                <h3 class="about-pillar__title">끊김 없는 몰입</h3>
                <p class="about-pillar__desc">여러 탭과 도구를 오가며 생기는 작업 단절을 줄이고 하나의 화면 흐름 안에서 발상을 이어갑니다.</p>
              </article>

              <article class="about-pillar about-reveal" style="--about-delay: 110ms;">
                <span class="about-pillar__num">02 / ACTIONABLE</span>
                <h3 class="about-pillar__title">실용적인 연결</h3>
                <p class="about-pillar__desc">스쳐 가는 영감에 머무르지 않고 즉시 복사 가능한 HEX 컬러와 검증된 시각 레퍼런스로 구체화합니다.</p>
              </article>

              <article class="about-pillar about-reveal" style="--about-delay: 220ms;">
                <span class="about-pillar__num">03 / CONNECTED</span>
                <h3 class="about-pillar__title">기록과 소통의 순환</h3>
                <p class="about-pillar__desc">개인 라이브러리에 작업물을 축적하고 커뮤니티 피드백을 통해 다음 창작의 동력을 얻습니다.</p>
              </article>
            </div>
          </div>
        </section>

        <!-- SECTION 03. WHAT WE CONNECT -->
        <section id="about-connect" class="about-connect" aria-labelledby="about-connect-heading">
          <div class="about-container">
            <div class="about-connect__header about-reveal">
              <span class="about-eyebrow">
                <span class="about-eyebrow__dot" aria-hidden="true"></span>
                02 · What We Connect
              </span>
              <h2 id="about-connect-heading" class="about-section-title">
                다섯 개의 핵심 공간,<br />하나의 디자인 워크플로우
              </h2>
              <p class="about-section-sub">
                FLoD 워크스페이스에 구현된 다섯 가지 기능을 통해 발상부터 아카이빙까지 직접 경험해보세요.
              </p>
            </div>

            <div class="about-features-grid">
              <!-- 1. Explore -->
              <article class="about-feature-card about-reveal" style="--about-delay: 0ms;">
                <div>
                  <div class="about-preview" aria-hidden="true">
                    <div class="about-preview__bar">
                      <span>🔍 ocean wave</span>
                      <span style="color:#12B5A8;">Pixabay</span>
                    </div>
                    <div class="about-preview__pills">
                      <span class="about-preview__pill about-preview__pill--active">전체</span>
                      <span class="about-preview__pill">사진</span>
                      <span class="about-preview__pill">일러스트</span>
                      <span class="about-preview__pill">벡터</span>
                    </div>
                    <div class="about-preview__thumbs">
                      <div class="about-preview__thumb" style="background:linear-gradient(135deg,#85B9FA,#4FE2D7);"></div>
                      <div class="about-preview__thumb" style="background:linear-gradient(135deg,#0B1324,#334155);"></div>
                      <div class="about-preview__thumb" style="background:linear-gradient(135deg,#CCFBF1,#93C5FD);"></div>
                    </div>
                  </div>

                  <div class="about-feature-card__meta">
                    <span class="about-feature-card__step">STEP 01</span>
                    <span class="about-feature-card__badge">Reference Search</span>
                  </div>
                  <h3 class="about-feature-card__title">Explore</h3>
                  <p class="about-feature-card__desc">
                    키워드 하나로 사진·일러스트·벡터 레퍼런스를 유형별로 빠르게 검색하고 원본 출처까지 안전하게 연결합니다.
                  </p>
                </div>
                <a href="#/explore" class="about-feature-card__link">
                  Explore 이동하기 <span aria-hidden="true">→</span>
                </a>
              </article>

              <!-- 2. Color Studio -->
              <article class="about-feature-card about-reveal" style="--about-delay: 90ms;">
                <div>
                  <div class="about-preview" aria-hidden="true">
                    <div class="about-preview__bar">
                      <span>🎨 브라우저 로컬 컬러 추출</span>
                      <span style="font-family:var(--about-font-mono);">HEX</span>
                    </div>
                    <div class="about-preview__swatches">
                      <div class="about-preview__swatch" style="background:#4FE2D7; color:#0B1324;">#4FE2D7</div>
                      <div class="about-preview__swatch" style="background:#85B9FA; color:#0B1324;">#85B9FA</div>
                      <div class="about-preview__swatch" style="background:#0B1324; color:#FFFFFF;">#0B1324</div>
                      <div class="about-preview__swatch" style="background:#EEF6FF; color:#0B1324;">#EEF6FF</div>
                    </div>
                  </div>

                  <div class="about-feature-card__meta">
                    <span class="about-feature-card__step">STEP 02</span>
                    <span class="about-feature-card__badge">Palette Extraction</span>
                  </div>
                  <h3 class="about-feature-card__title">Color Studio</h3>
                  <p class="about-feature-card__desc">
                    서버 업로드 없이 브라우저에서 이미지의 대표 색상과 팔레트를 추출하고, 원클릭 HEX 복사와 배색 제안을 확인합니다.
                  </p>
                </div>
                <a href="#/color-studio" class="about-feature-card__link">
                  Color Studio 이동하기 <span aria-hidden="true">→</span>
                </a>
              </article>

              <!-- 3. AI Studio -->
              <article class="about-feature-card about-reveal" style="--about-delay: 180ms;">
                <div>
                  <div class="about-preview" aria-hidden="true">
                    <div class="about-preview__bar">
                      <span>✨ 키워드: 바다 · Ocean</span>
                      <span style="color:#526178;">Curated Mock</span>
                    </div>
                    <div class="about-preview__pills">
                      <span class="about-preview__pill">#wave</span>
                      <span class="about-preview__pill">#breeze</span>
                      <span class="about-preview__pill">#coast</span>
                      <span class="about-preview__pill">돌고래 · 유리병</span>
                    </div>
                    <div style="display:flex; gap:8px;">
                      <span style="flex:1; height:28px; border-radius:8px; background:#85B9FA;"></span>
                      <span style="flex:1; height:28px; border-radius:8px; background:#4FE2D7;"></span>
                      <span style="flex:1; height:28px; border-radius:8px; background:#0F2942;"></span>
                    </div>
                  </div>

                  <div class="about-feature-card__meta">
                    <span class="about-feature-card__step">STEP 03</span>
                    <span class="about-feature-card__badge">Curated Inspiration</span>
                  </div>
                  <h3 class="about-feature-card__title">AI Studio</h3>
                  <p class="about-feature-card__desc">
                    사전 큐레이션된 추천 데이터를 바탕으로 주제어에 어울리는 연관 키워드, 컬러 팔레트, 동물·사물 모티프를 제안합니다.
                  </p>
                </div>
                <a href="#/ai-studio" class="about-feature-card__link">
                  AI Studio 이동하기 <span aria-hidden="true">→</span>
                </a>
              </article>

              <!-- 4. My Library -->
              <article class="about-feature-card about-feature-card--wide about-reveal" style="--about-delay: 100ms;">
                <div>
                  <div class="about-preview" aria-hidden="true">
                    <div class="about-preview__bar">
                      <span>🗂 Personal Design Archive</span>
                      <span style="color:#0D7A71;">JPG · PNG · WebP</span>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px; flex:1;">
                      <div style="border-radius:10px; background:#FFFFFF; border:1px solid #DCE5F0; padding:10px; display:flex; flex-direction:column; justify-content:space-between;">
                        <span class="about-preview__pill" style="align-self:flex-start; background:#EDFCF9; color:#0D7A71; border-color:#99F6E4;">Community 공개</span>
                        <strong style="font-size:0.78rem; color:#0B1324;">Brand Poster Concept</strong>
                      </div>
                      <div style="border-radius:10px; background:#FFFFFF; border:1px solid #DCE5F0; padding:10px; display:flex; flex-direction:column; justify-content:space-between;">
                        <span class="about-preview__pill" style="align-self:flex-start;">비공개 보관</span>
                        <strong style="font-size:0.78rem; color:#0B1324;">Draft Palette Study</strong>
                      </div>
                    </div>
                  </div>

                  <div class="about-feature-card__meta">
                    <span class="about-feature-card__step">STEP 04</span>
                    <span class="about-feature-card__badge">Personal Storage</span>
                  </div>
                  <h3 class="about-feature-card__title">My Library</h3>
                  <p class="about-feature-card__desc">
                    내 디자인 시안을 개인 보관함에 업로드해 태그와 설명을 기록하고, 공개 여부 전환·수정·삭제를 자유롭게 관리합니다.
                  </p>
                </div>
                <a href="#/library" class="about-feature-card__link">
                  My Library 이동하기 <span aria-hidden="true">→</span>
                </a>
              </article>

              <!-- 5. Community -->
              <article class="about-feature-card about-feature-card--wide about-reveal" style="--about-delay: 200ms;">
                <div>
                  <div class="about-preview" aria-hidden="true">
                    <div class="about-preview__bar">
                      <span>💬 Creator Feed</span>
                      <span style="color:#DC2626;">♥ 좋아요 · 댓글</span>
                    </div>
                    <div style="border-radius:10px; background:#FFFFFF; border:1px solid #DCE5F0; padding:12px; margin-top:10px; flex:1; display:flex; flex-direction:column; justify-content:space-between;">
                      <div style="display:flex; justify-content:space-between; font-size:0.76rem; font-weight:700; color:#0B1324;">
                        <span>Aqua Mint Identity System</span>
                        <span style="color:#526178;">by creator</span>
                      </div>
                      <div style="display:flex; gap:8px; align-items:center;">
                        <span class="about-preview__pill" style="background:#FEF2F2; color:#DC2626; border-color:#FECACA;">♥ 18</span>
                        <span class="about-preview__pill">댓글 4개</span>
                        <span class="about-preview__pill">#branding</span>
                      </div>
                    </div>
                  </div>

                  <div class="about-feature-card__meta">
                    <span class="about-feature-card__step">STEP 05</span>
                    <span class="about-feature-card__badge">Social Feedback</span>
                  </div>
                  <h3 class="about-feature-card__title">Community</h3>
                  <p class="about-feature-card__desc">
                    완성된 디자인을 커뮤니티 피드에 공유하고, 다른 크리에이터들과 좋아요 및 댓글로 실질적인 피드백을 나눕니다.
                  </p>
                </div>
                <a href="#/community" class="about-feature-card__link">
                  Community 이동하기 <span aria-hidden="true">→</span>
                </a>
              </article>
            </div>
          </div>
        </section>

        <!-- SECTION 04. BRAND MESSAGE -->
        <section id="about-message" class="about-message" aria-labelledby="about-message-heading">
          <div class="about-container about-message__inner">
            <span class="about-eyebrow about-reveal">
              <span class="about-eyebrow__dot" aria-hidden="true"></span>
              03 · Brand Message
            </span>

            <h2 id="about-message-heading" class="about-manifesto">
              <span class="about-manifesto-line about-manifesto-line--muted about-reveal" style="--about-delay: 0ms;">
                From scattered ideas
              </span>
              <span class="about-manifesto-line about-reveal" style="--about-delay: 140ms;">
                to a seamless flow.
              </span>
              <span class="about-manifesto-line about-manifesto-line--mint about-reveal" style="--about-delay: 280ms;">
                Design is a flow.
              </span>
            </h2>

            <div class="about-message__rule about-reveal" style="--about-delay: 360ms;" aria-hidden="true"></div>

            <p class="about-message__sub about-reveal" style="--about-delay: 420ms;">
              Good ideas deserve a better flow. 좋은 아이디어가 도구의 경계에서 멈추지 않도록,
              FLoD는 영감의 발견부터 결과물의 공유까지 가장 자연스러운 창작의 흐름을 만듭니다.
            </p>
          </div>
        </section>

        <!-- SECTION 05. FINAL CTA -->
        <section class="about-cta" aria-labelledby="about-cta-heading">
          <div class="about-container">
            <div class="about-cta__card about-reveal">
              <div class="about-cta__glow" aria-hidden="true"></div>
              <div class="about-cta__content">
                ${renderAboutLogo({ inverse: true })}
                <h2 id="about-cta-heading" class="about-cta__title">
                  지금, 당신의 아이디어를<br />하나의 흐름으로 연결하세요.
                </h2>
                <p class="about-cta__desc">
                  복잡한 준비 없이 FLoD 워크스페이스에서 바로 탐색하고 창작을 시작할 수 있습니다.
                </p>

                <div class="about-cta__actions">
                  <a href="#/" class="about-btn about-btn--mint about-btn--lg">
                    <span>Start Creating</span>
                    <span class="about-btn__arrow" aria-hidden="true">→</span>
                  </a>
                </div>

                <nav class="about-cta__quicklinks" aria-label="워크스페이스 바로가기">
                  <a href="#/" class="about-cta__quicklink">Workspace Home</a>
                  <a href="#/explore" class="about-cta__quicklink">Explore</a>
                  <a href="#/color-studio" class="about-cta__quicklink">Color Studio</a>
                  <a href="#/ai-studio" class="about-cta__quicklink">AI Studio</a>
                  <a href="#/library" class="about-cta__quicklink">My Library</a>
                  <a href="#/community" class="about-cta__quicklink">Community</a>
                </nav>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer class="about-footer">
        <div class="about-container about-footer__inner">
          <span>© 2026 FLoD (Flow + Design). All-in-One Creative Design Workspace.</span>
          <a href="#/" style="font-weight:700; color:var(--about-navy); text-decoration:underline;">워크스페이스로 이동 →</a>
        </div>
      </footer>
    </div>
  `;

  const pageEl = mountRoot.querySelector('.about-page');

  // 1. Logo click -> scroll smoothly to the top of Brand Introduction Page (Section 7)
  pageEl.querySelectorAll('[data-about-scroll-top]').forEach((logoBtn) => {
    logoBtn.addEventListener('click', () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  // 2. Smooth in-page section anchor buttons
  pageEl.querySelectorAll('[data-about-jump]').forEach((jumpBtn) => {
    jumpBtn.addEventListener('click', () => {
      const targetSel = jumpBtn.getAttribute('data-about-jump');
      const targetEl = targetSel ? pageEl.querySelector(targetSel) : null;
      if (targetEl) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        targetEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  // 3. Scroll reveal & Philosophy convergence observer
  const revealTargets = Array.from(pageEl.querySelectorAll('.about-reveal'));
  const convergenceStage = pageEl.querySelector('#about-convergence-stage');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let observer = null;
  if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
    convergenceStage?.classList.add('is-converged');
  } else {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            if (entry.target.id === 'about-convergence-stage') {
              entry.target.classList.add('is-converged');
            }
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.16, rootMargin: '0px 0px -40px 0px' }
    );
    revealTargets.forEach((el) => observer.observe(el));
  }

  // 4. Desktop-only subtle pointer parallax on Hero organic object (disabled on mobile/touch & reduced motion)
  const sculpture = pageEl.querySelector('#about-hero-sculpture');
  const heroSection = pageEl.querySelector('.about-hero');
  const canHoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let pointerHandler = null;

  if (!prefersReducedMotion && canHoverFine && heroSection && sculpture) {
    pointerHandler = (event) => {
      const rect = heroSection.getBoundingClientRect();
      const relX = (event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const relY = (event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      sculpture.style.setProperty('--about-px', `${(relX * 18).toFixed(1)}px`);
      sculpture.style.setProperty('--about-py', `${(relY * 14).toFixed(1)}px`);
    };
    heroSection.addEventListener('pointermove', pointerHandler, { passive: true });
  }

  activeAboutCleanup = () => {
    if (observer) observer.disconnect();
    if (pointerHandler && heroSection) {
      heroSection.removeEventListener('pointermove', pointerHandler);
    }
    restoreSeo();
  };
}
