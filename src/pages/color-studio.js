import { escapeHtml, copyHexToClipboard, showToast } from '../utils/dom.js';
import { extractColorsFromImageFile, extractColorsFromSampleArtwork } from '../utils/color.js';

export function renderColorStudioPage(container) {
  let activeObjectUrl = null;

  container.innerHTML = `
    <div class="container">
      <header class="page-header">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="page-header__eyebrow">Color & Pantone Workspace</span>
            <h1 class="page-header__title">Color Studio 이미지 컬러 추출</h1>
            <p class="page-header__desc">
              작업 중인 이미지에서 대표 색상과 주요 팔레트를 추출하고, HEX 코드 복사 및 조화로운 배색 제안을 확인하세요.
            </p>
          </div>
          <nav class="tab-bar" aria-label="컬러 워크스페이스 전환">
            <a href="#/color-studio" class="tab-btn is-active" aria-current="page">Color Studio</a>
            <a href="#/pantone" class="tab-btn">Pantone Archive</a>
          </nav>
        </div>
      </header>

      <div class="status-box status-box--notice" style="margin-bottom:24px;">
        <strong>브라우저 로컬 처리 안내:</strong>
        이 페이지에서 선택한 이미지는 컬러 추출 목적으로만 <strong>브라우저 내에서 즉시 처리되며 외부 서버에 업로드·저장되지 않습니다.</strong>
        작품을 영구 보관하려면 <a href="#/library" style="font-weight:800; text-decoration:underline;">My Library</a>를 이용해주세요.
      </div>

      <section class="dropzone" id="color-dropzone" style="margin-bottom:28px;">
        <p style="font-size:1.1rem; font-weight:800; margin-bottom:6px;">색상을 추출할 이미지 파일을 선택하거나 이곳에 끌어다 놓으세요</p>
        <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:18px;">
          권장 형식: JPG, PNG, WebP (최대 15MB 브라우저 로컬 분석)
        </p>
        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
          <label for="color-file-input" class="btn btn--primary" style="cursor:pointer;">
            내 기기에서 이미지 선택
          </label>
          <input
            type="file"
            id="color-file-input"
            class="sr-only"
            accept="image/jpeg,image/png,image/webp,image/gif"
          />
          <button type="button" id="color-sample-btn" class="btn btn--secondary">
            샘플 그래픽으로 즉시 테스트
          </button>
        </div>
        <div id="color-file-error" class="form-error" style="margin-top:12px;" aria-live="polite"></div>
      </section>

      <section id="color-analysis-result" aria-live="polite"></section>
    </div>
  `;

  const dropzone = container.querySelector('#color-dropzone');
  const fileInput = container.querySelector('#color-file-input');
  const sampleBtn = container.querySelector('#color-sample-btn');
  const errorEl = container.querySelector('#color-file-error');
  const resultEl = container.querySelector('#color-analysis-result');

  function renderExtractedResult(analysis, sourceName) {
    const allHexList = analysis.palette.map((p) => p.hex).join(', ');

    resultEl.innerHTML = `
      <div class="grid-2" style="margin-bottom:28px; align-items:start;">
        <div class="card">
          <div style="background:var(--surface-muted); padding:16px; display:flex; justify-content:center; align-items:center; min-height:240px; border-bottom:1px solid var(--border-subtle);">
            <img
              src="${escapeHtml(analysis.previewUrl)}"
              alt="${escapeHtml(sourceName)} 미리보기"
              style="max-height:320px; border-radius:8px; object-fit:contain;"
            />
          </div>
          <div class="card__body" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <strong style="font-size:0.95rem;">${escapeHtml(sourceName)}</strong>
              <span style="display:block; font-size:0.82rem; color:var(--text-muted);">해상도: ${analysis.width} × ${analysis.height}px · 서버 미저장(로컬 처리)</span>
            </div>
            <a href="#/library" class="btn btn--ghost btn--sm">내 라이브러리에 작업물 보관하러 가기 →</a>
          </div>
        </div>

        <div class="card">
          <div class="card__body">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
              <div>
                <span class="badge badge--mint" style="margin-bottom:6px;">추출 완료</span>
                <h2 style="font-size:1.3rem; margin:0;">주요 추출 팔레트 (${analysis.palette.length}색)</h2>
              </div>
              <button type="button" id="copy-all-palette-btn" class="btn btn--secondary btn--sm">
                전체 HEX 한 번에 복사
              </button>
            </div>

            <!-- Dominant Color Highlight -->
            <div style="display:flex; align-items:center; justify-content:space-between; gap:14px; padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-subtle); background:var(--bg-cool); margin-bottom:16px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:12px;">
                <span style="width:48px; height:48px; border-radius:10px; background:${escapeHtml(analysis.dominant.hex)}; border:1px solid rgba(0,0,0,0.08); flex-shrink:0;"></span>
                <div>
                  <span style="font-size:0.78rem; font-weight:700; color:var(--text-muted);">대표 색상 (Dominant)</span>
                  <strong style="display:block; font-family:var(--font-mono); font-size:1.1rem;">${escapeHtml(analysis.dominant.hex)}</strong>
                  <span style="font-size:0.8rem; color:var(--text-secondary);">RGB(${analysis.dominant.r}, ${analysis.dominant.g}, ${analysis.dominant.b}) · 비중 약 ${analysis.dominant.ratio}%</span>
                </div>
              </div>
              <button type="button" class="btn btn--primary btn--sm" data-copy-hex="${escapeHtml(analysis.dominant.hex)}">
                대표 HEX 복사
              </button>
            </div>

            <!-- Extracted Palette Grid -->
            <div class="swatch-grid">
              ${analysis.palette
                .map(
                  (swatch) => `
                    <div class="swatch-card">
                      <div class="swatch-card__color" style="background:${escapeHtml(swatch.hex)};"></div>
                      <div class="swatch-card__meta">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                          <span class="swatch-card__hex">${escapeHtml(swatch.hex)}</span>
                          <span style="font-size:0.74rem; color:var(--text-muted);">${swatch.ratio}%</span>
                        </div>
                        <button type="button" class="btn btn--secondary btn--sm" style="margin-top:4px; width:100%;" data-copy-hex="${escapeHtml(swatch.hex)}">
                          HEX 복사
                        </button>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Mock Harmony Recommendations -->
      <div class="card">
        <div class="card__body">
          <div style="margin-bottom:18px;">
            <span class="badge badge--sky" style="margin-bottom:6px;">Rule-Based Mock Harmony</span>
            <h3 style="font-size:1.25rem; margin-bottom:4px;">추출 색상 기반 추천 배색 제안</h3>
            <p style="font-size:0.9rem; color:var(--text-secondary); margin:0;">
              대표 컬러(<code>${escapeHtml(analysis.dominant.hex)}</code>)의 색상환 관계를 바탕으로 자동 계산된 프로토타입 배색 가이드입니다.
            </p>
          </div>

          <div class="grid-3">
            ${analysis.harmonies
              .map(
                (group) => `
                  <div style="border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:16px; background:var(--bg-cool);">
                    <h4 style="font-size:1.02rem; margin-bottom:6px;">${escapeHtml(group.title)}</h4>
                    <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px;">${escapeHtml(group.description)}</p>
                    <div style="display:flex; flex-direction:column; gap:8px;">
                      ${group.colors
                        .map(
                          (c) => `
                            <div style="display:flex; align-items:center; justify-content:space-between; background:var(--bg-primary); padding:7px 10px; border-radius:8px; border:1px solid var(--border-subtle);">
                              <div style="display:flex; align-items:center; gap:8px;">
                                <span style="width:24px; height:24px; border-radius:6px; background:${escapeHtml(c.hex)}; border:1px solid rgba(0,0,0,0.08);"></span>
                                <span style="font-size:0.83rem; font-weight:700;">${escapeHtml(c.name)}</span>
                              </div>
                              <button type="button" class="btn btn--ghost btn--sm" style="font-family:var(--font-mono); padding:4px 8px;" data-copy-hex="${escapeHtml(c.hex)}">
                                ${escapeHtml(c.hex)} 복사
                              </button>
                            </div>
                          `
                        )
                        .join('')}
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    resultEl.querySelectorAll('[data-copy-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        copyHexToClipboard(btn.getAttribute('data-copy-hex'));
      });
    });

    resultEl.querySelector('#copy-all-palette-btn')?.addEventListener('click', () => {
      copyHexToClipboard(allHexList);
    });
  }

  async function handleImageFile(file) {
    errorEl.textContent = '';
    if (!file) return;

    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      errorEl.textContent = 'JPG, PNG, WebP 등 래스터 이미지 파일만 지원합니다. (SVG 제외)';
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      errorEl.textContent = '15MB 이하의 이미지 파일을 선택해주세요.';
      return;
    }

    resultEl.innerHTML = `
      <div class="status-box">
        <div class="spinner" aria-hidden="true"></div>
        <p style="margin-top:10px; margin-bottom:0;">이미지 픽셀에서 대표 색상을 분석하는 중입니다...</p>
      </div>
    `;

    try {
      if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
        activeObjectUrl = null;
      }
      const analysis = await extractColorsFromImageFile(file);
      activeObjectUrl = analysis.previewUrl;
      renderExtractedResult(analysis, file.name);
    } catch (err) {
      errorEl.textContent = err.message || '색상 추출 중 오류가 발생했습니다.';
      resultEl.innerHTML = '';
    }
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) handleImageFile(file);
  });

  sampleBtn.addEventListener('click', () => {
    errorEl.textContent = '';
    const sampleAnalysis = extractColorsFromSampleArtwork();
    renderExtractedResult(sampleAnalysis, 'FLoD 스튜디오 샘플 그래픽');
    showToast('샘플 이미지에서 대표 컬러를 추출했습니다.', 'success');
  });

  dropzone.addEventListener('dragover', (event) => {
    event.preventDefault();
    dropzone.classList.add('is-dragover');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('is-dragover');
  });

  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = event.dataTransfer?.files?.[0];
    if (file) handleImageFile(file);
  });

  // Render initial sample so user immediately sees how palette & HEX copy work, while ready for file upload
  const initialSample = extractColorsFromSampleArtwork();
  renderExtractedResult(initialSample, '기본 미리보기 샘플 (새 이미지를 업로드해보세요)');
}

