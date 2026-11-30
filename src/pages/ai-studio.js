import { escapeHtml, copyHexToClipboard } from '../utils/dom.js';
import { QUICK_AI_KEYWORDS, getMockAiRecommendation } from '../data/mock-ai.js';

export function renderAiStudioPage(container, queryParams) {
  let currentKeyword = (queryParams.get('q') || '').trim();

  container.innerHTML = `
    <div class="container">
      <header class="page-header">
        <span class="page-header__eyebrow">AI Inspiration Studio · Prototype Mock</span>
        <h1 class="page-header__title">AI 키워드 영감 추천</h1>
        <p class="page-header__desc">
          하나의 주제 키워드에서 연관 단어, 어울리는 컬러 팔레트(HEX), 관련 동물과 사물 모티프를 확장해 디자인 시작점을 잡아보세요.
        </p>
      </header>

      <div class="status-box status-box--notice" style="margin-bottom:24px;">
        <strong>안내 (Prototype Mock Data):</strong>
        현재 버전은 실제 생성형 AI 모델을 호출하지 않으며, 브랜드 시연을 위해 구성된 로컬 큐레이션 추천 모듈(<code>src/data/mock-ai.js</code>)로 일관된 결과를 제공합니다.
      </div>

      <section class="card" style="margin-bottom:28px;">
        <div class="card__body">
          <form id="ai-studio-form" class="search-bar" style="margin-bottom:14px;" novalidate>
            <label for="ai-keyword-input" class="sr-only">영감 키워드 입력</label>
            <input
              type="text"
              id="ai-keyword-input"
              class="input"
              maxlength="60"
              placeholder="한국어 또는 영어 키워드 입력 (예: 바다, ocean, 미니멀, 숲, 노을, 카페, 브랜딩)"
              value="${escapeHtml(currentKeyword)}"
            />
            <button type="submit" class="btn btn--brand">영감 확장하기</button>
          </form>
          <div id="ai-input-error" class="form-error" style="margin-bottom:10px;"></div>

          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-size:0.82rem; font-weight:700; color:var(--text-muted);">지원 추천 키워드:</span>
            ${QUICK_AI_KEYWORDS.map(
              (item) => `
                <button
                  type="button"
                  class="chip ${currentKeyword.toLowerCase() === item.query ? 'is-active' : ''}"
                  data-ai-preset="${escapeHtml(item.query)}"
                >
                  ${escapeHtml(item.label)}
                </button>
              `
            ).join('')}
          </div>
        </div>
      </section>

      <section id="ai-result-container" aria-live="polite"></section>
    </div>
  `;

  const form = container.querySelector('#ai-studio-form');
  const input = container.querySelector('#ai-keyword-input');
  const errorEl = container.querySelector('#ai-input-error');
  const resultContainer = container.querySelector('#ai-result-container');

  function renderEmptyGuide() {
    resultContainer.innerHTML = `
      <div class="status-box">
        <h2 style="font-size:1.2rem; margin-bottom:8px;">키워드를 입력하거나 추천 칩을 선택해보세요</h2>
        <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:0;">
          예: <strong>바다(ocean)</strong>, <strong>숲(forest)</strong>, <strong>미니멀(minimal)</strong>, <strong>노을(sunset)</strong>, <strong>미래(cyber)</strong>, <strong>카페(cafe)</strong>, <strong>봄꽃(bloom)</strong>
        </p>
      </div>
    `;
  }

  function runRecommendation(keyword) {
    errorEl.textContent = '';
    const trimmed = String(keyword || '').trim();
    if (!trimmed) {
      renderEmptyGuide();
      return;
    }

    const rec = getMockAiRecommendation(trimmed);
    if (!rec) {
      renderEmptyGuide();
      return;
    }

    container.querySelectorAll('[data-ai-preset]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-ai-preset') === rec.keyword);
    });

    resultContainer.innerHTML = `
      ${
        !rec.isSupported
          ? `
            <div class="alert-banner alert-banner--info" style="margin-bottom:20px;">
              <strong>추천 데이터 준비 중:</strong> 입력하신 <strong>"${escapeHtml(rec.inputKeyword)}"</strong> 키워드는 아직 전용 큐레이션 사전에 등록되지 않아 기본 FLoD 영감 세트를 함께 표시합니다.
            </div>
          `
          : ''
      }

      <div class="card" style="margin-bottom:24px;">
        <div class="card__body">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap; margin-bottom:12px;">
            <div>
              <span class="badge ${rec.isSupported ? 'badge--mint' : 'badge--sky'}" style="margin-bottom:8px;">
                ${rec.isSupported ? '큐레이션 테마 매칭 완료' : '기본 추천 안내'}
              </span>
              <h2 style="font-size:1.5rem; margin-bottom:6px;">${escapeHtml(rec.label)}</h2>
            </div>
            <a href="#/explore?q=${encodeURIComponent(rec.inputKeyword)}" class="btn btn--secondary btn--sm">
              Explore에서 "${escapeHtml(rec.inputKeyword)}" 자료 검색 →
            </a>
          </div>
          <p style="font-size:1rem; color:var(--text-secondary); margin-bottom:0;">
            ${escapeHtml(rec.description)}
          </p>
        </div>
      </div>

      <!-- Colors Section -->
      <div class="card" style="margin-bottom:24px;">
        <div class="card__body">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
            <h3 style="font-size:1.18rem; margin:0;">추천 컬러 팔레트 (클릭하여 HEX 복사)</h3>
            <span style="font-size:0.82rem; color:var(--text-muted);">색상 카드를 클릭하면 클립보드에 복사됩니다</span>
          </div>
          <div class="swatch-grid">
            ${rec.colors
              .map(
                (color) => `
                  <div class="swatch-card">
                    <div class="swatch-card__color" style="background:${escapeHtml(color.hex)};"></div>
                    <div class="swatch-card__meta">
                      <strong style="font-size:0.88rem;">${escapeHtml(color.name)}</strong>
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-top:4px;">
                        <span class="swatch-card__hex">${escapeHtml(color.hex)}</span>
                        <button type="button" class="btn btn--secondary btn--sm" style="padding:3px 8px; font-size:0.75rem;" data-copy-hex="${escapeHtml(color.hex)}">
                          복사
                        </button>
                      </div>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      </div>

      <!-- Related Keywords, Animals, Objects -->
      <div class="grid-3">
        <div class="card">
          <div class="card__body">
            <h3 style="font-size:1.1rem; margin-bottom:12px;">연관 키워드</h3>
            <p style="font-size:0.83rem; color:var(--text-muted); margin-bottom:12px;">클릭하면 Explore 검색으로 연결됩니다.</p>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              ${rec.relatedKeywords
                .map(
                  (kw) => `<a href="#/explore?q=${encodeURIComponent(kw)}" class="chip">#${escapeHtml(kw)} ↗</a>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card__body">
            <h3 style="font-size:1.1rem; margin-bottom:12px;">관련 동물 모티프</h3>
            <ul style="margin:0; padding-left:18px; color:var(--text-primary); display:flex; flex-direction:column; gap:6px;">
              ${rec.animals.map((animal) => `<li>${escapeHtml(animal)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="card">
          <div class="card__body">
            <h3 style="font-size:1.1rem; margin-bottom:12px;">관련 사물 · 오브제</h3>
            <ul style="margin:0; padding-left:18px; color:var(--text-primary); display:flex; flex-direction:column; gap:6px;">
              ${rec.objects.map((obj) => `<li>${escapeHtml(obj)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;

    resultContainer.querySelectorAll('[data-copy-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        copyHexToClipboard(btn.getAttribute('data-copy-hex'));
      });
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const val = input.value.trim();
    if (!val) {
      errorEl.textContent = '추천을 실행할 키워드를 입력해주세요.';
      input.focus();
      return;
    }
    currentKeyword = val;
    window.history.replaceState(null, '', `#/ai-studio?q=${encodeURIComponent(val)}`);
    runRecommendation(val);
  });

  container.querySelectorAll('[data-ai-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const q = chip.getAttribute('data-ai-preset') || '';
      input.value = q;
      currentKeyword = q;
      window.history.replaceState(null, '', `#/ai-studio?q=${encodeURIComponent(q)}`);
      runRecommendation(q);
    });
  });

  if (currentKeyword) {
    runRecommendation(currentKeyword);
  } else {
    renderEmptyGuide();
  }
}

