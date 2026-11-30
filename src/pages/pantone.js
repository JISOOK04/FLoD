import { escapeHtml, copyHexToClipboard } from '../utils/dom.js';
import { PANTONE_SAMPLE_ARCHIVE } from '../data/pantone-samples.js';

export function renderPantonePage(container) {
  let activeFilter = 'all';

  container.innerHTML = `
    <div class="container">
      <header class="page-header">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="page-header__eyebrow">Color & Pantone Workspace · Sample Archive</span>
            <h1 class="page-header__title">Pantone Color Archive</h1>
            <p class="page-header__desc">
              올해 포커스 컬러와 아카이브 샘플 컬러의 분위기, 추천 배색, 실물 오브제 콘셉트 예시를 살펴보세요.
            </p>
          </div>
          <nav class="tab-bar" aria-label="컬러 워크스페이스 전환">
            <a href="#/color-studio" class="tab-btn">Color Studio</a>
            <a href="#/pantone" class="tab-btn is-active" aria-current="page">Pantone Archive</a>
          </nav>
        </div>
      </header>

      <div class="status-box status-box--notice" style="margin-bottom:24px;">
        <strong>샘플 아카이브 안내:</strong>
        본 페이지의 연도·테마 컬러칩 및 연관 상품 카드는 학과 과제 프로토타입 시연용으로 구성된 <strong>샘플/예시 데이터</strong>이며,
        공식 Pantone® 인증 데이터나 실제 판매·결제 상품이 아닙니다.
      </div>

      <div style="margin-bottom:24px;">
        <div class="tab-bar" role="tablist" aria-label="컬러 아카이브 구분 필터">
          <button type="button" class="tab-btn is-active" data-pantone-filter="all">전체 샘플 (${PANTONE_SAMPLE_ARCHIVE.length})</button>
          <button type="button" class="tab-btn" data-pantone-filter="featured">올해의 포커스 샘플</button>
          <button type="button" class="tab-btn" data-pantone-filter="archive">과거 아카이브 샘플</button>
        </div>
      </div>

      <section id="pantone-grid-container" class="grid-2"></section>
    </div>
  `;

  const gridEl = container.querySelector('#pantone-grid-container');

  function renderArchiveCards() {
    const items =
      activeFilter === 'all'
        ? PANTONE_SAMPLE_ARCHIVE
        : PANTONE_SAMPLE_ARCHIVE.filter((item) => item.periodGroup === activeFilter);

    gridEl.innerHTML = items
      .map(
        (item) => `
          <article class="card">
            <div style="min-height:148px; background:${escapeHtml(item.hex)}; color:${escapeHtml(item.textOnChip)}; padding:22px; display:flex; flex-direction:column; justify-content:space-between; border-bottom:1px solid var(--border-subtle);">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <span style="font-size:0.78rem; font-weight:800; opacity:0.9;">${escapeHtml(item.yearLabel)}</span>
                <span style="font-family:var(--font-mono); font-size:0.8rem; font-weight:700;">${escapeHtml(item.code)}</span>
              </div>
              <div>
                <h2 style="font-size:1.45rem; color:${escapeHtml(item.textOnChip)}; margin-bottom:2px;">${escapeHtml(item.name)}</h2>
                <span style="font-family:var(--font-mono); font-size:0.9rem; font-weight:700;">${escapeHtml(item.hex)}</span>
              </div>
            </div>

            <div class="card__body">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; gap:8px;">
                <span class="badge">${item.periodGroup === 'featured' ? '포커스 컬러 예시' : '아카이브 컬러 예시'}</span>
                <button type="button" class="btn btn--secondary btn--sm" data-copy-hex="${escapeHtml(item.hex)}">
                  메인 HEX (${escapeHtml(item.hex)}) 복사
                </button>
              </div>

              <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:18px;">
                ${escapeHtml(item.summary)}
              </p>

              <h3 style="font-size:0.92rem; font-weight:800; margin-bottom:8px;">추천 배색 조합 (클릭 시 HEX 복사)</h3>
              <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; margin-bottom:20px;">
                ${item.harmonies
                  .map(
                    (h) => `
                      <button
                        type="button"
                        data-copy-hex="${escapeHtml(h.hex)}"
                        style="border:1px solid var(--border-subtle); border-radius:8px; padding:8px; background:var(--bg-cool); text-align:left;"
                        title="${escapeHtml(h.hex)} 복사"
                      >
                        <span style="display:block; height:28px; border-radius:5px; background:${escapeHtml(h.hex)}; border:1px solid rgba(0,0,0,0.08); margin-bottom:5px;"></span>
                        <span style="display:block; font-size:0.78rem; font-weight:700;">${escapeHtml(h.name)}</span>
                        <span style="display:block; font-family:var(--font-mono); font-size:0.75rem; color:var(--text-muted);">${escapeHtml(h.hex)}</span>
                      </button>
                    `
                  )
                  .join('')}
              </div>

              <h3 style="font-size:0.92rem; font-weight:800; margin-bottom:8px;">컬러 적용 상품 콘셉트 예시 (비매품 샘플)</h3>
              <div style="display:flex; flex-direction:column; gap:8px;">
                ${item.productConcepts
                  .map(
                    (prod) => `
                      <div style="padding:10px 12px; border-radius:8px; background:var(--surface-muted); border:1px solid var(--border-subtle);">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:3px;">
                          <strong style="font-size:0.88rem;">${escapeHtml(prod.title)}</strong>
                          <span class="badge" style="background:var(--bg-primary);">${escapeHtml(prod.category)}</span>
                        </div>
                        <p style="margin:0; font-size:0.82rem; color:var(--text-secondary);">${escapeHtml(prod.description)}</p>
                      </div>
                    `
                  )
                  .join('')}
              </div>
            </div>
          </article>
        `
      )
      .join('');

    gridEl.querySelectorAll('[data-copy-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        copyHexToClipboard(btn.getAttribute('data-copy-hex'));
      });
    });
  }

  container.querySelectorAll('[data-pantone-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.getAttribute('data-pantone-filter') || 'all';
      container.querySelectorAll('[data-pantone-filter]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-pantone-filter') === activeFilter);
      });
      renderArchiveCards();
    });
  });

  renderArchiveCards();
}

