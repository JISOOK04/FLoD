import { escapeHtml, formatDate, showToast } from '../utils/dom.js';
import { getAuthState } from '../lib/supabase.js';
import { fetchCommunityPosts, togglePostLike } from '../lib/api.js';
import { openPostFormModal, openPostDetailModal } from '../components/post-modal.js';

export function renderCommunityPage(container) {
  let allPosts = [];
  let filterKeyword = '';

  container.innerHTML = `
    <div class="container">
      <header class="page-header">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="page-header__eyebrow">Creative Social Feed</span>
            <h1 class="page-header__title">Community 디자인 피드</h1>
            <p class="page-header__desc">
              완성한 작업물과 디자인 실험을 공유하고 좋아요와 댓글로 크리에이터들과 소통하세요.
            </p>
          </div>
          <div style="display:flex; gap:10px;">
            <button type="button" id="community-refresh-btn" class="btn btn--secondary">새로고침</button>
            <button type="button" id="community-create-btn" class="btn btn--brand">+ 새 게시물 작성</button>
          </div>
        </div>
      </header>

      <section class="card" style="margin-bottom:24px;">
        <div class="card__body" style="padding:14px 18px;">
          <div class="search-bar">
            <label for="community-filter-input" class="sr-only">게시물 제목 또는 태그 검색</label>
            <input
              type="search"
              id="community-filter-input"
              class="input"
              placeholder="피드 내 제목, 작성자, 태그(#)로 필터링..."
            />
          </div>
        </div>
      </section>

      <section id="community-feed-area" aria-live="polite"></section>
    </div>
  `;

  const feedArea = container.querySelector('#community-feed-area');
  const createBtn = container.querySelector('#community-create-btn');
  const refreshBtn = container.querySelector('#community-refresh-btn');
  const filterInput = container.querySelector('#community-filter-input');

  function renderPostsGrid() {
    const auth = getAuthState();
    const currentUserId = auth.user?.id || null;
    const kw = filterKeyword.trim().toLowerCase().replace(/^#/, '');

    const filtered = kw
      ? allPosts.filter(
          (p) =>
            p.title.toLowerCase().includes(kw) ||
            p.description.toLowerCase().includes(kw) ||
            (p.author?.username || '').toLowerCase().includes(kw) ||
            p.tags.some((t) => t.toLowerCase().includes(kw))
        )
      : allPosts;

    if (allPosts.length === 0) {
      feedArea.innerHTML = `
        <div class="status-box">
          <h2 style="font-size:1.2rem; margin-bottom:8px;">아직 게시된 커뮤니티 작품이 없습니다</h2>
          <p style="color:var(--text-secondary); margin-bottom:18px;">첫 번째 게시물을 업로드해 FLoD 커뮤니티를 시작해보세요.</p>
          <button type="button" id="empty-create-post-btn" class="btn btn--primary">첫 게시물 올리기</button>
        </div>
      `;
      feedArea.querySelector('#empty-create-post-btn')?.addEventListener('click', handleCreateClick);
      return;
    }

    if (filtered.length === 0) {
      feedArea.innerHTML = `
        <div class="status-box">
          <p style="font-weight:700; margin-bottom:4px;">"${escapeHtml(filterKeyword)}" 조건에 해당하는 게시물이 없습니다.</p>
          <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:0;">다른 검색어나 태그를 입력해보세요.</p>
        </div>
      `;
      return;
    }

    feedArea.innerHTML = `
      <div class="grid-3">
        ${filtered
          .map(
            (post) => `
              <article class="card card--interactive" style="display:flex; flex-direction:column;">
                <div
                  class="card__media"
                  data-open-detail="${escapeHtml(post.id)}"
                  style="cursor:pointer;"
                  role="button"
                  tabindex="0"
                  aria-label="${escapeHtml(post.title)} 상세 보기"
                >
                  <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" />
                </div>

                <div class="card__body" style="display:flex; flex-direction:column; flex:1;">
                  <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.8rem; color:var(--text-muted); margin-bottom:6px;">
                    <a href="#/profile?id=${encodeURIComponent(post.author.id)}" style="font-weight:800; color:var(--text-secondary);">
                      by ${escapeHtml(post.author.username)}
                    </a>
                    <span>${escapeHtml(formatDate(post.created_at))}</span>
                  </div>

                  <h2
                    style="font-size:1.12rem; margin-bottom:6px; cursor:pointer;"
                    data-open-detail="${escapeHtml(post.id)}"
                  >
                    ${escapeHtml(post.title)}
                  </h2>

                  <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:12px; flex:1;">
                    ${escapeHtml(
                      post.description
                        ? post.description.length > 84
                          ? `${post.description.slice(0, 84)}…`
                          : post.description
                        : '작품 설명이 없습니다.'
                    )}
                  </p>

                  ${
                    post.tags.length > 0
                      ? `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:12px;">
                          ${post.tags
                            .slice(0, 4)
                            .map((t) => `<button type="button" class="badge" style="border:none;" data-tag-chip="${escapeHtml(t)}">#${escapeHtml(t)}</button>`)
                            .join('')}
                         </div>`
                      : ''
                  }

                  <div style="display:flex; justify-content:space-between; align-items:center; padding-top:10px; border-top:1px solid var(--border-subtle);">
                    <button
                      type="button"
                      class="like-btn ${post.likedByMe ? 'is-liked' : ''}"
                      data-toggle-like="${escapeHtml(post.id)}"
                      aria-pressed="${post.likedByMe ? 'true' : 'false'}"
                    >
                      <span>${post.likedByMe ? '♥' : '♡'}</span>
                      <span>${post.likeCount}</span>
                    </button>

                    <button type="button" class="btn btn--ghost btn--sm" data-open-detail="${escapeHtml(post.id)}">
                      댓글 ${post.commentCount} · 상세 보기 →
                    </button>
                  </div>
                </div>
              </article>
            `
          )
          .join('')}
      </div>
    `;

    feedArea.querySelectorAll('[data-open-detail]').forEach((el) => {
      const openFn = () => {
        openPostDetailModal({
          postId: el.getAttribute('data-open-detail'),
          onChanged: loadFeed,
        });
      };
      el.addEventListener('click', openFn);
      if (el.getAttribute('role') === 'button') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFn();
          }
        });
      }
    });

    feedArea.querySelectorAll('[data-tag-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const tag = chip.getAttribute('data-tag-chip') || '';
        filterInput.value = `#${tag}`;
        filterKeyword = tag;
        renderPostsGrid();
      });
    });

    feedArea.querySelectorAll('[data-toggle-like]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!currentUserId) {
          showToast('좋아요는 로그인한 사용자만 남길 수 있습니다.', 'error');
          window.location.hash = '#/login?redirect=/community';
          return;
        }
        const postId = btn.getAttribute('data-toggle-like');
        const target = allPosts.find((p) => p.id === postId);
        if (!target) return;

        btn.disabled = true;
        try {
          await togglePostLike({
            postId,
            userId: currentUserId,
            currentlyLiked: target.likedByMe,
          });
          await loadFeed();
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
        }
      });
    });
  }

  async function loadFeed() {
    feedArea.innerHTML = `
      <div class="status-box">
        <div class="spinner" aria-hidden="true"></div>
        <p style="margin-top:10px; margin-bottom:0;">최신 커뮤니티 피드를 불러오는 중입니다...</p>
      </div>
    `;

    try {
      const auth = getAuthState();
      allPosts = await fetchCommunityPosts({
        limit: 50,
        currentUserId: auth.user?.id || null,
      });
      renderPostsGrid();
    } catch (err) {
      feedArea.innerHTML = `
        <div class="status-box status-box--error">
          <h2 style="font-size:1.15rem; color:#991B1B; margin-bottom:8px;">커뮤니티 피드 조회에 실패했습니다</h2>
          <p style="font-size:0.92rem; margin-bottom:16px;">${escapeHtml(err.message)}</p>
          <button type="button" id="community-error-retry" class="btn btn--secondary btn--sm">다시 시도</button>
        </div>
      `;
      feedArea.querySelector('#community-error-retry')?.addEventListener('click', loadFeed);
    }
  }

  function handleCreateClick() {
    const auth = getAuthState();
    if (!auth.user) {
      showToast('게시물 작성은 로그인 후 가능합니다.', 'error');
      window.location.hash = '#/login?redirect=/community';
      return;
    }
    openPostFormModal({
      mode: 'create',
      defaultPublic: true,
      onSaved: loadFeed,
    });
  }

  createBtn?.addEventListener('click', handleCreateClick);
  refreshBtn?.addEventListener('click', loadFeed);
  filterInput?.addEventListener('input', () => {
    filterKeyword = filterInput.value;
    renderPostsGrid();
  });

  loadFeed();
}

