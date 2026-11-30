import { escapeHtml, copyHexToClipboard } from '../utils/dom.js';
import { PANTONE_SAMPLE_ARCHIVE } from '../data/pantone-samples.js';
import { QUICK_AI_KEYWORDS, getMockAiRecommendation } from '../data/mock-ai.js';
import { fetchCommunityPosts } from '../lib/api.js';
import { getAuthState } from '../lib/supabase.js';
import { openPostDetailModal } from '../components/post-modal.js';

const EXPLORE_QUICK_TAGS = ['minimal', 'ocean', 'branding', 'typography', 'botanical', 'geometric'];

export function renderHomePage(container) {
  const featuredPantone = PANTONE_SAMPLE_ARCHIVE.slice(0, 3);
  const sampleAi = getMockAiRecommendation('ocean');

  container.classList.add('main-content--flush-bottom');
  container.innerHTML = `
    <!-- 1. Hero Section -->
    <section class="hero">
      <div class="container">
        <span class="page-header__eyebrow">All-in-One Creative Design Workspace</span>
        <h1 class="hero__title">
          Flow your ideas, <span class="hero__highlight">FLoD.</span>
        </h1>
        <p class="hero__lead">
          영감 키워드 발상부터 레퍼런스 탐색, 이미지 컬러 추출, 나만의 디자인 아카이빙과 커뮤니티 피드백까지.
          파편화된 디자인 과정을 하나의 매끄러운 흐름으로 연결하세요.
        </p>
        <div class="hero__actions">
          <a href="#/explore" class="btn btn--brand btn--lg">자료 탐색 시작하기</a>
          <a href="#/ai-studio" class="btn btn--primary btn--lg">AI 영감 추천받기</a>
          <a href="#/color-studio" class="btn btn--secondary btn--lg">Color Studio 열기</a>
        </div>
      </div>
    </section>

    <!-- 2. Core Feature Entry Cards -->
    <section class="section">
      <div class="container">
        <div class="section__head">
          <div>
            <h2 class="section__title">핵심 워크플로우</h2>
            <p class="section__subtitle">탭을 오가는 피로 없이 발상 · 탐색 · 컬러 설계를 한곳에서 이어가세요.</p>
          </div>
        </div>

        <div class="grid-3">
          <a href="#/ai-studio" class="card card--interactive">
            <div class="card__body">
              <span class="badge badge--mint" style="margin-bottom:12px;">Step 01 · Inspiration</span>
              <h3 style="font-size:1.25rem; margin-bottom:8px;">AI Inspiration Studio</h3>
              <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:16px;">
                하나의 키워드에서 연관 단어, 어울리는 컬러 HEX, 상징 동물과 사물 아이디어를 즉시 확장합니다.
              </p>
              <span style="font-weight:800; font-size:0.9rem; color:var(--color-sky-strong);">키워드 영감 열기 →</span>
            </div>
          </a>

          <a href="#/explore" class="card card--interactive">
            <div class="card__body">
              <span class="badge badge--sky" style="margin-bottom:12px;">Step 02 · Reference</span>
              <h3 style="font-size:1.25rem; margin-bottom:8px;">Resource Explorer</h3>
              <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:16px;">
                사진, 일러스트, 벡터 자료를 유형별로 빠르게 검색하고 원본 출처와 연결합니다.
              </p>
              <span style="font-weight:800; font-size:0.9rem; color:var(--color-sky-strong);">레퍼런스 검색하기 →</span>
            </div>
          </a>

          <a href="#/color-studio" class="card card--interactive">
            <div class="card__body">
              <span class="badge badge--mint" style="margin-bottom:12px;">Step 03 · Palette</span>
              <h3 style="font-size:1.25rem; margin-bottom:8px;">Color Studio</h3>
              <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:16px;">
                브라우저 내에서 이미지의 대표 색상을 추출하고 HEX 복사 및 조화로운 배색 제안을 확인합니다.
              </p>
              <span style="font-weight:800; font-size:0.9rem; color:var(--color-sky-strong);">컬러 추출해보기 →</span>
            </div>
          </a>
        </div>
      </div>
    </section>

    <!-- 3. Resource Explorer & AI Recommendation Preview -->
    <section class="section section--white">
      <div class="container">
        <div class="grid-2" style="align-items:center;">
          <div>
            <span class="badge badge--sky" style="margin-bottom:10px;">Quick Explore</span>
            <h2 class="section__title">원하는 무드로 바로 자료를 찾아보세요</h2>
            <p style="color:var(--text-secondary); margin-bottom:20px;">
              자주 쓰이는 디자인 키워드로 사진·일러스트·벡터 레퍼런스를 즉시 검색할 수 있습니다.
            </p>
            <form id="home-quick-search-form" class="search-bar" style="margin-bottom:16px;">
              <label for="home-search-input" class="sr-only">빠른 자료 검색어</label>
              <input
                type="search"
                id="home-search-input"
                class="input"
                placeholder="검색어 입력 (예: minimal poster, ocean, vector icon)"
              />
              <button type="submit" class="btn btn--primary">Explore 검색</button>
            </form>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              ${EXPLORE_QUICK_TAGS.map(
                (tag) => `<a href="#/explore?q=${encodeURIComponent(tag)}" class="chip">#${escapeHtml(tag)}</a>`
              ).join('')}
            </div>
          </div>

          <div class="card" style="background:var(--bg-cool);">
            <div class="card__body">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
                <span class="badge badge--mint">Mock AI 미리보기</span>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${QUICK_AI_KEYWORDS.slice(0, 4)
                    .map(
                      (k, idx) =>
                        `<button type="button" class="chip ${idx === 0 ? 'is-active' : ''}" data-home-ai-chip="${escapeHtml(k.query)}" style="padding:4px 10px; font-size:0.78rem;">${escapeHtml(k.label)}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <div id="home-ai-preview-box">
                ${renderHomeAiPreviewContent(sampleAi)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. Community / Portfolio Preview -->
    <section class="section">
      <div class="container">
        <div class="section__head">
          <div>
            <h2 class="section__title">Community 최근 창작물</h2>
            <p class="section__subtitle">디자이너들이 공유한 최신 작업물을 살펴보고 영감을 나누세요.</p>
          </div>
          <div style="display:flex; gap:8px;">
            <a href="#/library" class="btn btn--secondary btn--sm">내 라이브러리</a>
            <a href="#/community" class="btn btn--primary btn--sm">커뮤니티 전체 보기 →</a>
          </div>
        </div>

        <div id="home-community-preview">
          <div class="status-box">
            <div class="spinner" aria-hidden="true"></div>
            <p style="margin-top:10px; margin-bottom:0;">최근 커뮤니티 게시물을 불러오는 중입니다...</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. Pantone Color Content Preview -->
    <section class="section section--white">
      <div class="container">
        <div class="section__head">
          <div>
            <h2 class="section__title">Pantone Color Archive 샘플</h2>
            <p class="section__subtitle">디지털 컬러를 실물 오브제 콘셉트 및 추천 배색과 연결해보세요. (프로토타입 샘플 데이터)</p>
          </div>
          <a href="#/pantone" class="btn btn--secondary btn--sm">아카이브 전체 보기 →</a>
        </div>

        <div class="grid-3">
          ${featuredPantone
            .map(
              (item) => `
                <article class="card">
                  <div style="height:120px; background:${escapeHtml(item.hex)}; color:${escapeHtml(item.textOnChip)}; padding:16px; display:flex; flex-direction:column; justify-content:space-between;">
                    <span style="font-size:0.76rem; font-weight:800; opacity:0.85;">${escapeHtml(item.code)}</span>
                    <strong style="font-size:1.15rem;">${escapeHtml(item.name)}</strong>
                  </div>
                  <div class="card__body">
                    <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:14px;">${escapeHtml(item.summary)}</p>
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                      <code style="font-weight:700;">${escapeHtml(item.hex)}</code>
                      <button type="button" class="btn btn--secondary btn--sm" data-copy-hex="${escapeHtml(item.hex)}">
                        HEX 복사
                      </button>
                    </div>
                  </div>
                </article>
              `
            )
            .join('')}
        </div>
      </div>
    </section>

    <!-- 6. FLoD Font Promotional Banner (MUST be the final section of Home right above Footer) -->
    <section class="font-promo-section" aria-label="FLoD 전용 폰트 안내">
      <div class="container">
        <div class="font-promo-banner">
          <div style="max-width:620px; position:relative; z-index:1;">
            <span class="badge badge--mint" style="margin-bottom:10px;">FLoD Typography · Coming Soon</span>
            <h2 class="font-promo-banner__title">FLoD만의 폰트를 지금 사용해보세요.</h2>
            <p class="font-promo-banner__desc">
              크리에이티브 워크플로우의 가독성과 조형미를 담은 FLoD 전용 브랜드 서체 프로젝트를 소개합니다.
            </p>
          </div>
          <div style="position:relative; z-index:1;">
            <a href="#/font" class="btn btn--brand btn--lg">FLoD Font 페이지로 이동 →</a>
          </div>
        </div>
      </div>
    </section>
  `;

  // Bind Quick Search form
  const quickSearchForm = container.querySelector('#home-quick-search-form');
  const quickSearchInput = container.querySelector('#home-search-input');
  quickSearchForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const q = quickSearchInput.value.trim();
    window.location.hash = q ? `#/explore?q=${encodeURIComponent(q)}` : '#/explore';
  });

  // Bind Mock AI Preview switcher
  const aiPreviewBox = container.querySelector('#home-ai-preview-box');
  container.querySelectorAll('[data-home-ai-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const q = chip.getAttribute('data-home-ai-chip');
      container.querySelectorAll('[data-home-ai-chip]').forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      const rec = getMockAiRecommendation(q);
      if (rec && aiPreviewBox) {
        aiPreviewBox.innerHTML = renderHomeAiPreviewContent(rec);
        bindCopyButtons(aiPreviewBox);
      }
    });
  });

  bindCopyButtons(container);
  loadCommunityPreview(container.querySelector('#home-community-preview'));
}

function renderHomeAiPreviewContent(rec) {
  if (!rec) return '';
  return `
    <h3 style="font-size:1.15rem; margin-bottom:6px;">${escapeHtml(rec.label)}</h3>
    <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:14px;">${escapeHtml(rec.description)}</p>
    <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:8px; margin-bottom:14px;">
      ${rec.colors
        .map(
          (c) => `
            <button
              type="button"
              data-copy-hex="${escapeHtml(c.hex)}"
              style="border:1px solid var(--border-subtle); border-radius:8px; padding:6px; background:var(--bg-primary); text-align:left;"
              title="${escapeHtml(c.hex)} 복사"
            >
              <span style="display:block; height:32px; border-radius:5px; background:${escapeHtml(c.hex)}; margin-bottom:4px;"></span>
              <span style="display:block; font-size:0.75rem; font-family:var(--font-mono); font-weight:700;">${escapeHtml(c.hex)}</span>
            </button>
          `
        )
        .join('')}
    </div>
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <span style="font-size:0.82rem; color:var(--text-muted);">연관: ${escapeHtml(rec.relatedKeywords.slice(0, 4).join(' · '))}</span>
      <a href="#/ai-studio?q=${encodeURIComponent(rec.keyword)}" style="font-size:0.86rem; font-weight:800; color:var(--color-sky-strong);">
        AI Studio에서 자세히 보기 →
      </a>
    </div>
  `;
}

function bindCopyButtons(scope) {
  scope?.querySelectorAll('[data-copy-hex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      copyHexToClipboard(btn.getAttribute('data-copy-hex'));
    });
  });
}

async function loadCommunityPreview(previewContainer) {
  if (!previewContainer) return;
  const auth = getAuthState();

  try {
    const posts = await fetchCommunityPosts({ limit: 3, currentUserId: auth.user?.id || null });
    if (posts.length === 0) {
      previewContainer.innerHTML = `
        <div class="status-box">
          <p style="font-weight:700; margin-bottom:6px;">아직 등록된 커뮤니티 작품이 없습니다.</p>
          <p style="color:var(--text-secondary); font-size:0.92rem; margin-bottom:16px;">첫 번째 디자인을 공유하고 피드를 채워보세요.</p>
          <a href="#/community" class="btn btn--primary btn--sm">첫 게시물 올리기</a>
        </div>
      `;
      return;
    }

    previewContainer.innerHTML = `
      <div class="grid-3">
        ${posts
          .map(
            (post) => `
              <article class="card card--interactive" data-open-post="${escapeHtml(post.id)}" tabindex="0" role="button" aria-label="${escapeHtml(post.title)} 상세 보기">
                <div class="card__media">
                  <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" />
                </div>
                <div class="card__body">
                  <h3 style="font-size:1.08rem; margin-bottom:6px;">${escapeHtml(post.title)}</h3>
                  <p style="font-size:0.88rem; color:var(--text-secondary); margin-bottom:12px;">
                    ${escapeHtml(post.description ? post.description.slice(0, 70) : '설명이 없습니다.')}
                  </p>
                  <div style="display:flex; justify-content:space-between; font-size:0.82rem; color:var(--text-muted);">
                    <span>by ${escapeHtml(post.author.username)}</span>
                    <span>♥ ${post.likeCount} · 댓글 ${post.commentCount}</span>
                  </div>
                </div>
              </article>
            `
          )
          .join('')}
      </div>
    `;

    previewContainer.querySelectorAll('[data-open-post]').forEach((card) => {
      const openHandler = () => {
        openPostDetailModal({
          postId: card.getAttribute('data-open-post'),
          onChanged: () => loadCommunityPreview(previewContainer),
        });
      };
      card.addEventListener('click', openHandler);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openHandler();
        }
      });
    });
  } catch (err) {
    previewContainer.innerHTML = `
      <div class="status-box status-box--error">
        <p style="font-weight:700; margin-bottom:8px;">커뮤니티 미리보기를 불러오지 못했습니다.</p>
        <p style="font-size:0.9rem; margin-bottom:14px;">${escapeHtml(err.message)}</p>
        <button type="button" id="home-community-retry" class="btn btn--secondary btn--sm">다시 시도</button>
      </div>
    `;
    previewContainer.querySelector('#home-community-retry')?.addEventListener('click', () => {
      previewContainer.innerHTML = `<div class="status-box"><div class="spinner"></div></div>`;
      loadCommunityPreview(previewContainer);
    });
  }
}

