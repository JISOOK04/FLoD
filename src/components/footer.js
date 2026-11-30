import { getBrandLogoUrl } from '../utils/constants.js';
import { escapeHtml } from '../utils/dom.js';

export function renderFooter() {
  const logoUrl = getBrandLogoUrl();
  const brandHtml = logoUrl
    ? `<img src="${escapeHtml(logoUrl)}" alt="FLoD 로고" class="brand-link__img" />`
    : `<span class="brand-link__wordmark">FLoD</span>`;

  return `
    <footer class="site-footer">
      <div class="container">
        <div class="site-footer__grid">
          <div>
            <a href="#/" class="brand-link" aria-label="FLoD 홈">
              ${brandHtml}
            </a>
            <p class="site-footer__desc">
              <strong>Flow + Design</strong> — 파편화된 자료 조사, 영감 확장, 컬러 추출, 창작물 아카이빙과 커뮤니티 소통을 하나의 흐름으로 연결하는 크리에이티브 워크스페이스 프로토타입입니다.
            </p>
          </div>

          <div>
            <h3 class="site-footer__heading">Workspace</h3>
            <ul class="site-footer__links">
              <li><a href="#/">Home</a></li>
              <li><a href="#/explore">Explore (자료 탐색)</a></li>
              <li><a href="#/ai-studio">AI Studio (영감 추천)</a></li>
              <li><a href="#/color-studio">Color Studio (컬러 추출)</a></li>
              <li><a href="#/pantone">Pantone Archive</a></li>
            </ul>
          </div>

          <div>
            <h3 class="site-footer__heading">Community & Account</h3>
            <ul class="site-footer__links">
              <li><a href="#/community">Community 피드</a></li>
              <li><a href="#/library">My Library</a></li>
              <li><a href="#/profile">Profile</a></li>
              <li><a href="#/font">FLoD Font (준비 중)</a></li>
            </ul>
          </div>
        </div>

        <div class="site-footer__bottom">
          <span>© 2026 FLoD Web Prototype. Built for academic creative workflow demonstration.</span>
          <span>
            자료 검색 출처: <a href="https://pixabay.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;">Pixabay API</a> ·
            AI 추천 및 Pantone 아카이브는 프로토타입 시연용 샘플 데이터입니다.
          </span>
        </div>
      </div>
    </footer>
  `;
}

