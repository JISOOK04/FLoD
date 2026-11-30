import { PIXABAY_TYPES } from '../utils/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { searchPixabayResources } from '../lib/api.js';

const SUGGESTED_QUERIES = ['minimal design', 'ocean wave', 'abstract gradient', 'botanical illustration', 'geometric icon', 'workspace'];

function getMediaBadgeInfo(hit) {
  const rawType = String(hit.type || '').toLowerCase();
  const cat = hit.categoryType || (rawType.startsWith('vector') ? 'vector' : rawType.includes('illustration') ? 'illustration' : 'photo');

  if (cat === 'vector') {
    return { label: '벡터 (Vector)', className: 'badge--mint' };
  }
  if (cat === 'illustration') {
    return { label: '일러스트 (Illustration)', className: 'badge--sky' };
  }
  return { label: '사진 (Photo)', className: 'badge--dark' };
}

export function renderExplorePage(container, queryParams) {
  let currentQuery = (queryParams.get('q') || '').trim();
  let currentType = queryParams.get('type') || 'all';
  let currentPage = Math.max(1, Number.parseInt(queryParams.get('page') || '1', 10) || 1);

  if (!PIXABAY_TYPES.some((t) => t.value === currentType)) {
    currentType = 'all';
  }

  container.innerHTML = `
    <div class="container">
      <header class="page-header">
        <span class="page-header__eyebrow">Resource Explorer · Powered by Pixabay</span>
        <h1 class="page-header__title">Explore 레퍼런스 탐색</h1>
        <p class="page-header__desc">
          키워드와 자료 유형(전체 · 사진 · 일러스트 · 벡터)으로 작업에 필요한 시각 레퍼런스를 탐색하세요.
          카드를 클릭하면 원본 Pixabay 자료 페이지가 새 탭에서 열립니다.
        </p>
      </header>

      <section class="card" style="margin-bottom:28px;">
        <div class="card__body">
          <form id="explore-search-form" class="search-bar" style="margin-bottom:16px;" novalidate>
            <label for="explore-query-input" class="sr-only">레퍼런스 검색어 입력</label>
            <input
              type="search"
              id="explore-query-input"
              class="input"
              maxlength="100"
              placeholder="찾고 싶은 레퍼런스 키워드를 입력하세요 (예: ocean, poster, icon, floral)"
              value="${escapeHtml(currentQuery)}"
            />
            <button type="submit" id="explore-submit-btn" class="btn btn--primary">검색하기</button>
          </form>
          <div id="explore-input-error" class="form-error" style="margin-bottom:10px;"></div>

          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px;">
            <div class="tab-bar" role="tablist" aria-label="자료 유형 필터">
              ${PIXABAY_TYPES.map(
                (typeItem) => `
                  <button
                    type="button"
                    role="tab"
                    aria-selected="${currentType === typeItem.value ? 'true' : 'false'}"
                    class="tab-btn ${currentType === typeItem.value ? 'is-active' : ''}"
                    data-type-filter="${escapeHtml(typeItem.value)}"
                  >
                    ${escapeHtml(typeItem.label)}
                  </button>
                `
              ).join('')}
            </div>

            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span style="font-size:0.82rem; color:var(--text-muted); font-weight:700;">추천 검색어:</span>
              ${SUGGESTED_QUERIES.map(
                (word) => `<button type="button" class="chip" data-quick-query="${escapeHtml(word)}" style="padding:4px 10px; font-size:0.8rem;">${escapeHtml(word)}</button>`
              ).join('')}
            </div>
          </div>
        </div>
      </section>

      <section id="explore-results-area" aria-live="polite"></section>

      <div style="margin-top:28px; text-align:right; font-size:0.82rem; color:var(--text-muted);">
        검색 결과 이미지는 FLoD 서버에 무단 복제·저장되지 않으며
        <a href="https://pixabay.com/" target="_blank" rel="noopener noreferrer" style="font-weight:700; text-decoration:underline;">Pixabay API</a>를 통해 실시간 중계됩니다.
      </div>
    </div>
  `;

  const form = container.querySelector('#explore-search-form');
  const queryInput = container.querySelector('#explore-query-input');
  const inputError = container.querySelector('#explore-input-error');
  const resultsArea = container.querySelector('#explore-results-area');

  function renderIdleState() {
    resultsArea.innerHTML = `
      <div class="status-box">
        <h2 style="font-size:1.2rem; margin-bottom:8px;">검색어를 입력해 자료 탐색을 시작하세요</h2>
        <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:16px;">
          상단 검색창에 키워드를 입력하거나 추천 검색어 칩을 클릭하면 사진·일러스트·벡터 자료를 조회합니다.
        </p>
      </div>
    `;
  }

  async function executeSearch() {
    inputError.textContent = '';
    const trimmed = currentQuery.trim();
    if (!trimmed) {
      renderIdleState();
      return;
    }

    resultsArea.innerHTML = `
      <div class="status-box">
        <div class="spinner" aria-hidden="true"></div>
        <p style="margin-top:10px; margin-bottom:0;">"${escapeHtml(trimmed)}" 레퍼런스를 검색하는 중입니다...</p>
      </div>
    `;

    try {
      const perPage = 24;
      const result = await searchPixabayResources({
        q: trimmed,
        imageType: currentType,
        page: currentPage,
        perPage,
      });

      const hits = Array.isArray(result?.hits) ? result.hits : [];
      const totalHits = typeof result?.totalHits === 'number' ? result.totalHits : hits.length;
      const totalPages = Math.max(1, Math.ceil(totalHits / perPage));

      if (hits.length === 0) {
        resultsArea.innerHTML = `
          <div class="status-box">
            <h2 style="font-size:1.2rem; margin-bottom:8px;">검색 결과가 없습니다</h2>
            <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:0;">
              "${escapeHtml(trimmed)}" (${escapeHtml(currentType)}) 조건에 일치하는 자료를 찾지 못했습니다. 다른 키워드나 '전체' 필터를 선택해보세요.
            </p>
          </div>
        `;
        return;
      }

      resultsArea.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
          <p style="margin:0; font-size:0.92rem; color:var(--text-secondary);">
            <strong>"${escapeHtml(trimmed)}"</strong> 검색 결과 총 <strong>${totalHits.toLocaleString()}</strong>건 (페이지 ${currentPage} / ${totalPages})
          </p>
          <a href="https://pixabay.com/" target="_blank" rel="noopener noreferrer" class="badge">출처: Pixabay ↗</a>
        </div>

        <div class="masonry-grid">
          ${hits
            .map((hit) => {
              const badge = getMediaBadgeInfo(hit);
              const imgSrc = hit.webformatURL || hit.previewURL || '';
              const tagList = hit.tags
                ? hit.tags
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .slice(0, 4)
                : [];
              const altText = tagList.length > 0 ? `${tagList.join(', ')} (${badge.label})` : 'Pixabay 검색 자료';

              return `
                <a
                  href="${escapeHtml(hit.pageURL || 'https://pixabay.com/')}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="card card--interactive"
                  aria-label="${escapeHtml(altText)} — 새 탭에서 Pixabay 원본 페이지 열기"
                >
                  <div class="card__media" style="${badge.label.includes('벡터') ? 'background: repeating-conic-gradient(#F1F5F9 0% 25%, #FFFFFF 0% 50%) 50% / 18px 18px;' : ''}">
                    ${
                      imgSrc
                        ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(altText)}" loading="lazy" style="${badge.label.includes('벡터') ? 'object-fit:contain; padding:12px;' : ''}" />`
                        : ''
                    }
                    <span class="badge ${badge.className}" style="position:absolute; top:10px; left:10px;">
                      ${escapeHtml(badge.label)}
                    </span>
                  </div>
                  <div class="card__body" style="padding:14px 16px;">
                    <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:10px;">
                      ${
                        tagList.length > 0
                          ? tagList.map((t) => `<span class="badge">#${escapeHtml(t)}</span>`).join('')
                          : `<span class="badge">Pixabay Resource</span>`
                      }
                    </div>
                    <div style="display:flex; align-items:center; justify-content:space-between; font-size:0.82rem; color:var(--text-muted);">
                      <span>작가: <strong>${escapeHtml(hit.user || 'Pixabay')}</strong></span>
                      <span style="color:var(--color-sky-strong); font-weight:700;">Pixabay 원본 ↗</span>
                    </div>
                  </div>
                </a>
              `;
            })
            .join('')}
        </div>

        <nav aria-label="검색 결과 페이지 이동" style="display:flex; justify-content:center; align-items:center; gap:12px; margin-top:32px;">
          <button type="button" id="explore-prev-page" class="btn btn--secondary btn--sm" ${currentPage <= 1 ? 'disabled' : ''}>
            ← 이전 페이지
          </button>
          <span style="font-size:0.9rem; font-weight:700;">${currentPage} / ${totalPages}</span>
          <button type="button" id="explore-next-page" class="btn btn--secondary btn--sm" ${currentPage >= totalPages ? 'disabled' : ''}>
            다음 페이지 →
          </button>
        </nav>
      `;

      resultsArea.querySelector('#explore-prev-page')?.addEventListener('click', () => {
        if (currentPage > 1) {
          currentPage -= 1;
          syncUrlQuietly();
          executeSearch();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });

      resultsArea.querySelector('#explore-next-page')?.addEventListener('click', () => {
        if (currentPage < totalPages) {
          currentPage += 1;
          syncUrlQuietly();
          executeSearch();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    } catch (err) {
      resultsArea.innerHTML = `
        <div class="status-box status-box--error">
          <h2 style="font-size:1.18rem; color:#991B1B; margin-bottom:8px;">자료 검색 요청에 실패했습니다</h2>
          <p style="font-size:0.93rem; margin-bottom:16px;">${escapeHtml(err.message)}</p>
          <button type="button" id="explore-retry-btn" class="btn btn--secondary btn--sm">다시 시도</button>
        </div>
      `;
      resultsArea.querySelector('#explore-retry-btn')?.addEventListener('click', executeSearch);
    }
  }

  function syncUrlQuietly() {
    const params = new URLSearchParams();
    if (currentQuery) params.set('q', currentQuery);
    if (currentType !== 'all') params.set('type', currentType);
    if (currentPage > 1) params.set('page', String(currentPage));
    const qs = params.toString();
    const targetHash = `#/explore${qs ? `?${qs}` : ''}`;
    window.history.replaceState(null, '', targetHash);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const val = queryInput.value.trim();
    if (!val) {
      inputError.textContent = '검색어를 입력해주세요.';
      queryInput.focus();
      return;
    }
    currentQuery = val;
    currentPage = 1;
    syncUrlQuietly();
    executeSearch();
  });

  container.querySelectorAll('[data-type-filter]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const selectedType = tabBtn.getAttribute('data-type-filter') || 'all';
      currentType = selectedType;
      currentPage = 1;

      container.querySelectorAll('[data-type-filter]').forEach((b) => {
        const active = b.getAttribute('data-type-filter') === currentType;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      if (queryInput.value.trim()) {
        currentQuery = queryInput.value.trim();
        syncUrlQuietly();
        executeSearch();
      }
    });
  });

  container.querySelectorAll('[data-quick-query]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const word = chip.getAttribute('data-quick-query') || '';
      queryInput.value = word;
      currentQuery = word;
      currentPage = 1;
      syncUrlQuietly();
      executeSearch();
    });
  });

  if (currentQuery) {
    executeSearch();
  } else {
    renderIdleState();
  }
}

