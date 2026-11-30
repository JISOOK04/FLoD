import {
  escapeHtml,
  formatDate,
  validateImageFile,
  openModal,
  closeModal,
  showToast,
} from '../utils/dom.js';
import { getAuthState } from '../lib/supabase.js';
import { fetchProfileById, fetchUserPosts, updateMyProfile } from '../lib/api.js';
import { openPostDetailModal } from '../components/post-modal.js';

export function renderProfilePage(container, queryParams) {
  const auth = getAuthState();
  const requestedUserId = (queryParams.get('id') || '').trim();
  const targetUserId = requestedUserId || auth.user?.id || '';

  if (!targetUserId) {
    container.innerHTML = `
      <div class="container" style="padding-top:48px;">
        <div class="status-box" style="max-width:560px; margin:0 auto;">
          <span class="badge badge--sky" style="margin-bottom:10px;">Creator Profile</span>
          <h1 style="font-size:1.5rem; margin-bottom:8px;">내 프로필을 보려면 로그인해주세요</h1>
          <p style="color:var(--text-secondary); margin-bottom:22px;">
            로그인 후 프로필 이미지, 닉네임, 자기소개를 설정하고 포트폴리오 목록을 관리할 수 있습니다.
          </p>
          <div style="display:flex; justify-content:center; gap:10px;">
            <a href="#/login?redirect=/profile" class="btn btn--primary">로그인</a>
            <a href="#/signup?redirect=/profile" class="btn btn--secondary">회원가입</a>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const isOwnProfile = Boolean(auth.user && auth.user.id === targetUserId);

  container.innerHTML = `
    <div class="container" style="padding-top:36px;">
      <div id="profile-main-area">
        <div class="status-box">
          <div class="spinner" aria-hidden="true"></div>
          <p style="margin-top:10px; margin-bottom:0;">프로필 정보를 불러오는 중입니다...</p>
        </div>
      </div>
    </div>
  `;

  const mainArea = container.querySelector('#profile-main-area');

  async function loadProfileAndWorks() {
    try {
      const [profileRecord, posts] = await Promise.all([
        fetchProfileById(targetUserId),
        fetchUserPosts({
          targetUserId,
          includePrivate: isOwnProfile,
          currentUserId: auth.user?.id || null,
        }),
      ]);

      if (!profileRecord && !isOwnProfile) {
        mainArea.innerHTML = `
          <div class="status-box">
            <h1 style="font-size:1.3rem; margin-bottom:8px;">존재하지 않는 사용자 프로필입니다</h1>
            <a href="#/community" class="btn btn--secondary btn--sm">커뮤니티로 돌아가기</a>
          </div>
        `;
        return;
      }

      const profile = profileRecord || {
        id: targetUserId,
        username: auth.user?.user_metadata?.username || auth.user?.email?.split('@')[0] || 'Creator',
        bio: '',
        avatar_url: null,
        created_at: auth.user?.created_at || new Date().toISOString(),
      };

      const initial = (profile.username || 'F').slice(0, 1).toUpperCase();
      const publicPostsCount = posts.filter((p) => p.is_public).length;

      mainArea.innerHTML = `
        <section class="profile-banner" style="margin-bottom:36px;">
          <div class="profile-banner__left">
            ${
              profile.avatar_url
                ? `<img src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(profile.username)} 프로필 사진" class="profile-avatar-lg" />`
                : `<div class="profile-avatar-lg" aria-hidden="true">${escapeHtml(initial)}</div>`
            }
            <div>
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
                <h1 style="font-size:1.65rem; margin:0;">${escapeHtml(profile.username)}</h1>
                <span class="badge ${isOwnProfile ? 'badge--mint' : ''}">
                  ${isOwnProfile ? '내 프로필' : '크리에이터 프로필 (읽기 전용)'}
                </span>
              </div>
              <p style="color:var(--text-secondary); max-width:560px; margin-bottom:8px; white-space:pre-wrap;">
                ${escapeHtml(profile.bio || '등록된 자기소개가 아직 없습니다.')}
              </p>
              <div style="display:flex; gap:14px; font-size:0.84rem; color:var(--text-muted); flex-wrap:wrap;">
                <span>가입일: ${escapeHtml(formatDate(profile.created_at))}</span>
                <span>공개 게시물: <strong>${publicPostsCount}</strong>개</span>
                ${isOwnProfile ? `<span>전체 보관 디자인: <strong>${posts.length}</strong>개</span>` : ''}
              </div>
            </div>
          </div>

          ${
            isOwnProfile
              ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button type="button" id="edit-profile-btn" class="btn btn--primary">프로필 수정</button>
                  <a href="#/library" class="btn btn--secondary">My Library 관리</a>
                </div>
              `
              : ''
          }
        </section>

        <section>
          <div class="section__head">
            <div>
              <h2 class="section__title">${isOwnProfile ? '내 게시물 및 포트폴리오' : `${escapeHtml(profile.username)}님의 공개 포트폴리오`}</h2>
              <p class="section__subtitle">카드를 클릭하면 상세 정보와 댓글을 확인할 수 있습니다.</p>
            </div>
          </div>

          ${
            posts.length === 0
              ? `
                <div class="status-box">
                  <p style="margin-bottom:${isOwnProfile ? '14px' : '0'}; color:var(--text-secondary);">
                    ${isOwnProfile ? '아직 등록한 디자인이나 게시물이 없습니다.' : '공개된 게시물이 없습니다.'}
                  </p>
                  ${isOwnProfile ? `<a href="#/library" class="btn btn--primary btn--sm">새 디자인 업로드하기</a>` : ''}
                </div>
              `
              : `
                <div class="grid-3">
                  ${posts
                    .map(
                      (post) => `
                        <article
                          class="card card--interactive"
                          data-profile-post="${escapeHtml(post.id)}"
                          tabindex="0"
                          role="button"
                          aria-label="${escapeHtml(post.title)} 상세 보기"
                        >
                          <div class="card__media">
                            <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" />
                            ${
                              isOwnProfile
                                ? `<span class="badge ${post.is_public ? 'badge--mint' : 'badge--dark'}" style="position:absolute; top:10px; left:10px;">
                                    ${post.is_public ? '공개' : '비공개'}
                                   </span>`
                                : ''
                            }
                          </div>
                          <div class="card__body">
                            <h3 style="font-size:1.08rem; margin-bottom:6px;">${escapeHtml(post.title)}</h3>
                            <div style="display:flex; justify-content:space-between; font-size:0.82rem; color:var(--text-muted);">
                              <span>${escapeHtml(formatDate(post.created_at))}</span>
                              <span>♥ ${post.likeCount} · 댓글 ${post.commentCount}</span>
                            </div>
                          </div>
                        </article>
                      `
                    )
                    .join('')}
                </div>
              `
          }
        </section>
      `;

      mainArea.querySelector('#edit-profile-btn')?.addEventListener('click', () => {
        openProfileEditModal(profile, loadProfileAndWorks);
      });

      mainArea.querySelectorAll('[data-profile-post]').forEach((card) => {
        const openFn = () => {
          openPostDetailModal({
            postId: card.getAttribute('data-profile-post'),
            onChanged: loadProfileAndWorks,
          });
        };
        card.addEventListener('click', openFn);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFn();
          }
        });
      });
    } catch (err) {
      mainArea.innerHTML = `
        <div class="status-box status-box--error">
          <h2 style="font-size:1.15rem; color:#991B1B; margin-bottom:8px;">프로필 조회 중 오류가 발생했습니다</h2>
          <p style="font-size:0.92rem; margin-bottom:16px;">${escapeHtml(err.message)}</p>
          <button type="button" id="profile-retry-btn" class="btn btn--secondary btn--sm">다시 시도</button>
        </div>
      `;
      mainArea.querySelector('#profile-retry-btn')?.addEventListener('click', loadProfileAndWorks);
    }
  }

  loadProfileAndWorks();
}

function openProfileEditModal(profile, onUpdated) {
  openModal({
    title: '내 프로필 수정',
    contentHtml: `
      <form id="profile-edit-form" novalidate>
        <div id="profile-edit-alert"></div>

        <div class="form-group">
          <label class="form-label" for="profile-avatar-input">프로필 이미지 변경 (선택)</label>
          <input
            type="file"
            id="profile-avatar-input"
            class="input"
            accept="image/jpeg,image/png,image/webp"
          />
          <span class="form-hint">JPG, PNG, WebP (최대 5MB · SVG 제외)</span>
          <div id="profile-avatar-error" class="form-error"></div>
        </div>

        <div class="form-group">
          <label class="form-label" for="profile-username-input">닉네임 *</label>
          <input
            type="text"
            id="profile-username-input"
            class="input"
            maxlength="40"
            value="${escapeHtml(profile.username)}"
            required
          />
          <div id="profile-username-error" class="form-error"></div>
        </div>

        <div class="form-group">
          <label class="form-label" for="profile-bio-input">자기소개</label>
          <textarea
            id="profile-bio-input"
            class="textarea"
            maxlength="500"
            placeholder="관심 있는 디자인 분야나 한 줄 소개를 입력해주세요."
          >${escapeHtml(profile.bio || '')}</textarea>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px;">
          <button type="button" class="btn btn--secondary" data-modal-close="true">취소</button>
          <button type="submit" id="profile-save-btn" class="btn btn--primary">저장하기</button>
        </div>
      </form>
    `,
    onMount(modalBody) {
      const form = modalBody.querySelector('#profile-edit-form');
      const avatarInput = modalBody.querySelector('#profile-avatar-input');
      const avatarError = modalBody.querySelector('#profile-avatar-error');
      const usernameInput = modalBody.querySelector('#profile-username-input');
      const usernameError = modalBody.querySelector('#profile-username-error');
      const bioInput = modalBody.querySelector('#profile-bio-input');
      const alertEl = modalBody.querySelector('#profile-edit-alert');
      const saveBtn = modalBody.querySelector('#profile-save-btn');

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        avatarError.textContent = '';
        usernameError.textContent = '';
        alertEl.innerHTML = '';

        const username = usernameInput.value.trim();
        if (!username) {
          usernameError.textContent = '닉네임을 입력해주세요.';
          usernameInput.focus();
          return;
        }

        const avatarFile = avatarInput.files?.[0] || null;
        if (avatarFile) {
          const check = validateImageFile(avatarFile);
          if (!check.valid) {
            avatarError.textContent = check.error;
            return;
          }
        }

        saveBtn.disabled = true;
        saveBtn.textContent = '저장 중...';

        try {
          await updateMyProfile({
            userId: profile.id,
            username,
            bio: bioInput.value,
            avatarFile,
            currentAvatarUrl: profile.avatar_url,
          });
          showToast('프로필이 수정되었습니다.', 'success');
          closeModal();
          onUpdated?.();
        } catch (err) {
          alertEl.innerHTML = `<div class="alert-banner alert-banner--error">${escapeHtml(err.message)}</div>`;
          saveBtn.disabled = false;
          saveBtn.textContent = '저장하기';
        }
      });
    },
  });
}

