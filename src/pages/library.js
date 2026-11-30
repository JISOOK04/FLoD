import { escapeHtml, formatDate, showToast } from '../utils/dom.js';
import { getAuthState } from '../lib/supabase.js';
import { fetchUserPosts, deleteDesignPost } from '../lib/api.js';
import { openPostFormModal, openPostDetailModal } from '../components/post-modal.js';

export function renderLibraryPage(container) {
  const auth = getAuthState();

  // Section 4.8: Non-logged-in users are guided to the Login page
  if (!auth.user) {
    container.innerHTML = `
      <div class="container" style="padding-top:48px;">
        <div class="status-box" style="max-width:560px; margin:0 auto;">
          <span class="badge badge--sky" style="margin-bottom:10px;">Protected Workspace</span>
          <h1 style="font-size:1.5rem; margin-bottom:8px;">My Library는 로그인이 필요합니다</h1>
          <p style="color:var(--text-secondary); margin-bottom:22px;">
            개인 디자인 작업물을 안전하게 업로드하고 수정·관리하려면 먼저 로그인해주세요.
          </p>
          <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
            <a href="#/login?redirect=/library" class="btn btn--primary">로그인 페이지로 이동</a>
            <a href="#/signup?redirect=/library" class="btn btn--secondary">회원가입</a>
          </div>
        </div>
      </div>
    `;
    return;
  }

  let myDesigns = [];
  let visibilityFilter = 'all'; // all | public | private

  container.innerHTML = `
    <div class="container">
      <header class="page-header">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="page-header__eyebrow">Personal Design Archive</span>
            <h1 class="page-header__title">My Library 내 디자인 보관함</h1>
            <p class="page-header__desc">
              업로드한 개인 디자인 시안과 커뮤니티 공개 작품을 한곳에서 조회·수정·삭제하세요.
            </p>
          </div>
          <button type="button" id="library-upload-btn" class="btn btn--brand">+ 새 디자인 등록</button>
        </div>
      </header>

      <div style="margin-bottom:24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div class="tab-bar" role="tablist" aria-label="공개 상태별 필터">
          <button type="button" class="tab-btn is-active" data-lib-filter="all">전체 내 디자인</button>
          <button type="button" class="tab-btn" data-lib-filter="public">Community 공개작</button>
          <button type="button" class="tab-btn" data-lib-filter="private">나만 보기 (비공개)</button>
        </div>
        <button type="button" id="library-refresh-btn" class="btn btn--ghost btn--sm">목록 새로고침</button>
      </div>

      <section id="library-list-area" aria-live="polite"></section>
    </div>
  `;

  const listArea = container.querySelector('#library-list-area');
  const uploadBtn = container.querySelector('#library-upload-btn');
  const refreshBtn = container.querySelector('#library-refresh-btn');

  function renderDesigns() {
    const items = myDesigns.filter((item) => {
      if (visibilityFilter === 'public') return Boolean(item.is_public);
      if (visibilityFilter === 'private') return !item.is_public;
      return true;
    });

    if (myDesigns.length === 0) {
      listArea.innerHTML = `
        <div class="status-box">
          <h2 style="font-size:1.2rem; margin-bottom:8px;">아직 업로드한 디자인이 없습니다</h2>
          <p style="color:var(--text-secondary); margin-bottom:18px;">
            JPG, PNG, WebP 이미지를 등록해 나만의 디자인 아카이브를 만들어보세요.
          </p>
          <button type="button" id="library-empty-upload" class="btn btn--primary">첫 디자인 등록하기</button>
        </div>
      `;
      listArea.querySelector('#library-empty-upload')?.addEventListener('click', openUploadModal);
      return;
    }

    if (items.length === 0) {
      listArea.innerHTML = `
        <div class="status-box">
          <p style="margin:0; color:var(--text-secondary);">선택한 필터에 해당하는 디자인이 없습니다.</p>
        </div>
      `;
      return;
    }

    listArea.innerHTML = `
      <div class="grid-3">
        ${items
          .map(
            (design) => `
              <article class="card" style="display:flex; flex-direction:column;">
                <div
                  class="card__media"
                  data-lib-detail="${escapeHtml(design.id)}"
                  style="cursor:pointer;"
                  role="button"
                  tabindex="0"
                  aria-label="${escapeHtml(design.title)} 상세 보기"
                >
                  <img src="${escapeHtml(design.imageUrl)}" alt="${escapeHtml(design.title)}" loading="lazy" />
                  <span class="badge ${design.is_public ? 'badge--mint' : 'badge--dark'}" style="position:absolute; top:10px; left:10px;">
                    ${design.is_public ? 'Community 공개' : '비공개 보관'}
                  </span>
                </div>

                <div class="card__body" style="display:flex; flex-direction:column; flex:1;">
                  <span style="font-size:0.78rem; color:var(--text-muted); margin-bottom:4px;">
                    등록일: ${escapeHtml(formatDate(design.created_at))}
                  </span>
                  <h2 style="font-size:1.12rem; margin-bottom:6px;">${escapeHtml(design.title)}</h2>
                  <p style="font-size:0.88rem; color:var(--text-secondary); margin-bottom:12px; flex:1;">
                    ${escapeHtml(design.description ? design.description.slice(0, 80) : '설명이 없습니다.')}
                  </p>

                  ${
                    design.tags.length > 0
                      ? `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:14px;">
                          ${design.tags.map((t) => `<span class="badge">#${escapeHtml(t)}</span>`).join('')}
                         </div>`
                      : ''
                  }

                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding-top:12px; border-top:1px solid var(--border-subtle);">
                    <button type="button" class="btn btn--ghost btn--sm" data-lib-detail="${escapeHtml(design.id)}">
                      상세 보기
                    </button>
                    <div style="display:flex; gap:6px;">
                      <button type="button" class="btn btn--secondary btn--sm" data-lib-edit="${escapeHtml(design.id)}">수정</button>
                      <button type="button" class="btn btn--danger btn--sm" data-lib-delete="${escapeHtml(design.id)}">삭제</button>
                    </div>
                  </div>
                </div>
              </article>
            `
          )
          .join('')}
      </div>
    `;

    listArea.querySelectorAll('[data-lib-detail]').forEach((el) => {
      const openFn = () => {
        openPostDetailModal({
          postId: el.getAttribute('data-lib-detail'),
          onChanged: loadLibrary,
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

    listArea.querySelectorAll('[data-lib-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-lib-edit');
        const target = myDesigns.find((d) => d.id === id);
        if (!target) return;
        openPostFormModal({
          mode: 'edit',
          existingPost: target,
          defaultPublic: target.is_public,
          onSaved: loadLibrary,
        });
      });
    });

    listArea.querySelectorAll('[data-lib-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-lib-delete');
        const target = myDesigns.find((d) => d.id === id);
        if (!target) return;

        const ok = window.confirm(`"${target.title}" 디자인을 삭제하시겠습니까?`);
        if (!ok) return;

        btn.disabled = true;
        try {
          await deleteDesignPost({
            postId: target.id,
            userId: auth.user.id,
            imagePath: target.image_path,
          });
          showToast('디자인이 삭제되었습니다.', 'success');
          await loadLibrary();
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
        }
      });
    });
  }

  async function loadLibrary() {
    listArea.innerHTML = `
      <div class="status-box">
        <div class="spinner" aria-hidden="true"></div>
        <p style="margin-top:10px; margin-bottom:0;">내 디자인 목록을 불러오는 중입니다...</p>
      </div>
    `;

    try {
      myDesigns = await fetchUserPosts({
        targetUserId: auth.user.id,
        includePrivate: true,
        currentUserId: auth.user.id,
      });
      renderDesigns();
    } catch (err) {
      listArea.innerHTML = `
        <div class="status-box status-box--error">
          <h2 style="font-size:1.15rem; color:#991B1B; margin-bottom:8px;">내 라이브러리를 불러오지 못했습니다</h2>
          <p style="font-size:0.92rem; margin-bottom:16px;">${escapeHtml(err.message)}</p>
          <button type="button" id="library-retry-btn" class="btn btn--secondary btn--sm">다시 시도</button>
        </div>
      `;
      listArea.querySelector('#library-retry-btn')?.addEventListener('click', loadLibrary);
    }
  }

  function openUploadModal() {
    openPostFormModal({
      mode: 'create',
      defaultPublic: false,
      onSaved: loadLibrary,
    });
  }

  uploadBtn?.addEventListener('click', openUploadModal);
  refreshBtn?.addEventListener('click', loadLibrary);

  container.querySelectorAll('[data-lib-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      visibilityFilter = tab.getAttribute('data-lib-filter') || 'all';
      container.querySelectorAll('[data-lib-filter]').forEach((t) => {
        t.classList.toggle('is-active', t.getAttribute('data-lib-filter') === visibilityFilter);
      });
      renderDesigns();
    });
  });

  loadLibrary();
}

