import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';

import { initAuthSession, subscribeAuth, getAuthState } from './lib/supabase.js';
import { closeModal } from './utils/dom.js';
import { renderHeader, bindHeaderEvents } from './components/header.js';
import { renderFooter } from './components/footer.js';

import { renderHomePage } from './pages/home.js';
import { renderExplorePage } from './pages/explore.js';
import { renderAiStudioPage } from './pages/ai-studio.js';
import { renderColorStudioPage } from './pages/color-studio.js';
import { renderPantonePage } from './pages/pantone.js';
import { renderCommunityPage } from './pages/community.js';
import { renderLibraryPage } from './pages/library.js';
import { renderProfilePage } from './pages/profile.js';
import { renderAuthPage } from './pages/auth.js';
import { renderFontPage } from './pages/font.js';
import { renderAboutPage, unmountAboutPage } from './pages/about.js';

const PAGE_TITLES = {
  '/': 'FLoD — Flow your ideas, FLoD.',
  '/explore': 'Explore 자료 탐색 — FLoD',
  '/ai-studio': 'AI Studio 영감 추천 — FLoD',
  '/color-studio': 'Color Studio 컬러 추출 — FLoD',
  '/pantone': 'Pantone Archive — FLoD',
  '/community': 'Community 피드 — FLoD',
  '/library': 'My Library — FLoD',
  '/profile': 'Profile — FLoD',
  '/login': '로그인 — FLoD',
  '/signup': '회원가입 — FLoD',
  '/reset-password': '비밀번호 재설정 — FLoD',
  '/font': 'FLoD Font (준비 중) — FLoD',
  '/about': 'About FLoD — Flow your ideas, FLoD.',
};

const KNOWN_ROUTES = new Set(Object.keys(PAGE_TITLES));

/**
 * Parses hash-based routes (#/explore?q=ocean) for full GitHub Pages compatibility (Section 10.2).
 * Also normalizes direct local pathname visits (e.g. /font -> #/font).
 */
function parseCurrentRoute() {
  const rawHash = window.location.hash;

  if (!rawHash) {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
    let relPath = window.location.pathname;
    if (base && relPath.startsWith(base)) {
      relPath = relPath.slice(base.length) || '/';
    }
    if (relPath !== '/' && relPath !== '/index.html' && KNOWN_ROUTES.has(relPath)) {
      window.history.replaceState(null, '', `${base || ''}/#${relPath}${window.location.search}`);
      return { path: relPath, query: new URLSearchParams(window.location.search) };
    }
    return { path: '/', query: new URLSearchParams() };
  }

  const withoutHash = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  const [rawPath, rawQuery = ''] = withoutHash.split('?');
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const cleanPath = normalizedPath.length > 1 ? normalizedPath.replace(/\/+$/, '') : '/';

  return {
    path: cleanPath,
    query: new URLSearchParams(rawQuery),
  };
}

let lastRenderedRouteKey = '';

function renderApp({ forceMainRender = true } = {}) {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  const { path, query } = parseCurrentRoute();
  const routeKey = `${path}?${query.toString()}`;
  document.title = PAGE_TITLES[path] || 'FLoD — Flow your ideas, FLoD.';

  if (!forceMainRender && path === '/about') {
    return;
  }

  if (!forceMainRender && appRoot.querySelector('#header-slot')) {
    const headerSlot = appRoot.querySelector('#header-slot');
    headerSlot.innerHTML = renderHeader(path);
    bindHeaderEvents(headerSlot);
    return;
  }

  closeModal();

  if (path === '/about') {
    renderAboutPage(appRoot);
    if (lastRenderedRouteKey !== routeKey) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      lastRenderedRouteKey = routeKey;
    }
    return;
  }

  unmountAboutPage();

  appRoot.innerHTML = `
    <div id="header-slot">${renderHeader(path)}</div>
    <main id="main-content" class="main-content" tabindex="-1"></main>
    ${renderFooter()}
  `;

  bindHeaderEvents(appRoot.querySelector('#header-slot'));
  const mainEl = appRoot.querySelector('#main-content');

  switch (path) {
    case '/':
      renderHomePage(mainEl);
      break;
    case '/explore':
      renderExplorePage(mainEl, query);
      break;
    case '/ai-studio':
      renderAiStudioPage(mainEl, query);
      break;
    case '/color-studio':
      renderColorStudioPage(mainEl);
      break;
    case '/pantone':
      renderPantonePage(mainEl);
      break;
    case '/community':
      renderCommunityPage(mainEl);
      break;
    case '/library':
      renderLibraryPage(mainEl);
      break;
    case '/profile':
      renderProfilePage(mainEl, query);
      break;
    case '/login':
      renderAuthPage(mainEl, 'login', query);
      break;
    case '/signup':
      renderAuthPage(mainEl, 'signup', query);
      break;
    case '/reset-password':
      renderAuthPage(mainEl, 'reset-password', query);
      break;
    case '/font':
      renderFontPage(mainEl);
      break;
    default:
      mainEl.innerHTML = `
        <div class="container" style="padding-top:56px;">
          <div class="status-box" style="max-width:520px; margin:0 auto;">
            <h1 style="font-size:1.5rem; margin-bottom:8px;">페이지를 찾을 수 없습니다</h1>
            <p style="color:var(--text-secondary); margin-bottom:18px;">요청하신 경로가 존재하지 않습니다. 홈에서 다시 시작해보세요.</p>
            <a href="#/" class="btn btn--primary">Home으로 이동</a>
          </div>
        </div>
      `;
      break;
  }

  if (lastRenderedRouteKey !== routeKey) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    lastRenderedRouteKey = routeKey;
  }
}

async function bootstrap() {
  await initAuthSession();
  renderApp({ forceMainRender: true });

  window.addEventListener('hashchange', () => {
    renderApp({ forceMainRender: true });
  });

  let previousUserId = getAuthState().user?.id || null;
  subscribeAuth((state) => {
    const nextUserId = state.user?.id || null;
    const authIdentityChanged = previousUserId !== nextUserId;
    previousUserId = nextUserId;

    const { path } = parseCurrentRoute();
    const authSensitiveRoutes = new Set(['/library', '/profile', '/login', '/signup']);
    if (authIdentityChanged && authSensitiveRoutes.has(path)) {
      renderApp({ forceMainRender: true });
    } else {
      renderApp({ forceMainRender: false });
    }
  });
}

bootstrap();

