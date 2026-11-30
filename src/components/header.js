import { getBrandLogoUrl } from '../utils/constants.js';
import { escapeHtml, showToast } from '../utils/dom.js';
import { getAuthState } from '../lib/supabase.js';
import { signOutUser } from '../lib/api.js';

const NAV_ITEMS = [
  { path: '/', label: 'Home', match: ['/'] },
  { path: '/explore', label: 'Explore', match: ['/explore'] },
  { path: '/ai-studio', label: 'AI Studio', match: ['/ai-studio'] },
  { path: '/color-studio', label: 'Color & Pantone', match: ['/color-studio', '/pantone'] },
  { path: '/community', label: 'Community', match: ['/community'] },
  { path: '/library', label: 'My Library', match: ['/library'] },
];

function renderBrandMarkup() {
  const logoUrl = getBrandLogoUrl();
  if (logoUrl) {
    return `<img src="${escapeHtml(logoUrl)}" alt="FLoD 로고" class="brand-link__img" />`;
  }
  return `<span class="brand-link__wordmark" data-logo-slot="text-fallback">FLoD</span>`;
}

function renderAuthActions(authState) {
  if (authState.user) {
    const displayName =
      authState.profile?.username ||
      authState.user.user_metadata?.username ||
      (authState.user.email ? authState.user.email.split('@')[0] : 'Profile');
    const avatarUrl = authState.profile?.avatar_url || '';
    const initial = displayName.slice(0, 1).toUpperCase();

    return `
      <a href="#/profile" class="user-pill" title="내 프로필 보기">
        ${
          avatarUrl
            ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(displayName)} 프로필 이미지" class="user-pill__avatar" />`
            : `<span class="user-pill__avatar" aria-hidden="true">${escapeHtml(initial)}</span>`
        }
        <span>${escapeHtml(displayName)}</span>
      </a>
      <button type="button" class="btn btn--secondary btn--sm" data-action="logout">로그아웃</button>
    `;
  }

  return `
    <a href="#/login" class="btn btn--ghost btn--sm">로그인</a>
    <a href="#/signup" class="btn btn--primary btn--sm">회원가입</a>
  `;
}

export function renderHeader(currentPath = '/') {
  const authState = getAuthState();
  const authHtml = renderAuthActions(authState);

  return `
    <header class="site-header">
      <div class="container site-header__inner">
        <a href="#/" class="brand-link" aria-label="FLoD 홈으로 이동">
          ${renderBrandMarkup()}
        </a>

        <button
          type="button"
          class="mobile-menu-btn"
          data-action="toggle-mobile-nav"
          aria-expanded="false"
          aria-controls="site-primary-nav"
          aria-label="내비게이션 메뉴 열기"
        >
          ☰
        </button>

        <nav id="site-primary-nav" class="site-nav" aria-label="주요 메뉴">
          <ul class="nav-list">
            ${NAV_ITEMS.map((item) => {
              const active = item.match.includes(currentPath);
              return `
                <li>
                  <a
                    href="#${item.path}"
                    class="nav-link ${active ? 'is-active' : ''}"
                    ${active ? 'aria-current="page"' : ''}
                  >
                    ${escapeHtml(item.label)}
                  </a>
                </li>
              `;
            }).join('')}
          </ul>
          <div class="header-actions--mobile">
            ${authHtml}
          </div>
        </nav>

        <div class="header-actions header-actions--desktop">
          ${authHtml}
        </div>
      </div>
    </header>
  `;
}

export function bindHeaderEvents(headerContainer) {
  if (!headerContainer) return;

  const menuBtn = headerContainer.querySelector('[data-action="toggle-mobile-nav"]');
  const navEl = headerContainer.querySelector('#site-primary-nav');

  menuBtn?.addEventListener('click', () => {
    const isOpen = navEl?.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    menuBtn.textContent = isOpen ? '✕' : '☰';
  });

  headerContainer.querySelectorAll('[data-action="logout"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await signOutUser();
        showToast('로그아웃되었습니다.', 'success');
        window.location.hash = '#/';
      } catch (err) {
        showToast(err.message || '로그아웃 중 오류가 발생했습니다.', 'error');
        btn.disabled = false;
      }
    });
  });
}

