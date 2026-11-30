import {
  escapeHtml,
  formatDateTime,
  parseTagsInput,
  validateImageFile,
  openModal,
  closeModal,
  showToast,
} from '../utils/dom.js';
import { getAuthState } from '../lib/supabase.js';
import {
  fetchPostDetail,
  createDesignPost,
  updateDesignPost,
  deleteDesignPost,
  togglePostLike,
  createPostComment,
  deletePostComment,
} from '../lib/api.js';

export function openPostFormModal({ mode = 'create', existingPost = null, defaultPublic = true, onSaved }) {
  const auth = getAuthState();
  if (!auth.user) {
    showToast('로그인이 필요한 기능입니다.', 'error');
    window.location.hash = '#/login';
    return;
  }

  const isEdit = mode === 'edit' && existingPost;
  const modalTitle = isEdit ? '디자인 / 게시물 수정' : defaultPublic ? '새 커뮤니티 게시물 작성' : '내 라이브러리에 새 디자인 등록';
  const initialPublic = isEdit ? Boolean(existingPost.is_public) : Boolean(defaultPublic);

  openModal({
    title: modalTitle,
    contentHtml: `
      <form id="post-editor-form" novalidate>
        <div id="post-form-alert"></div>

        <div class="form-group">
          <label class="form-label" for="post-image-input">
            디자인 이미지 ${isEdit ? '(변경 시에만 선택)' : '*'}
          </label>
          <input
            type="file"
            id="post-image-input"
            class="input"
            accept="image/jpeg,image/png,image/webp"
            ${isEdit ? '' : 'required'}
          />
          <span class="form-hint">허용 형식: JPG, PNG, WebP (최대 5MB · 보안상 SVG 제외)</span>
          <div id="post-image-error" class="form-error" aria-live="polite"></div>
          <div id="post-image-preview-wrap" style="margin-top:8px; ${isEdit && existingPost.imageUrl ? '' : 'display:none;'}">
            <img
              id="post-image-preview"
              src="${isEdit && existingPost.imageUrl ? escapeHtml(existingPost.imageUrl) : ''}"
              alt="선택된 디자인 미리보기"
              style="max-height:220px; border-radius:10px; border:1px solid var(--border-subtle); object-fit:contain;"
            />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="post-title-input">제목 *</label>
          <input
            type="text"
            id="post-title-input"
            class="input"
            maxlength="120"
            placeholder="작품 제목을 입력하세요"
            value="${isEdit ? escapeHtml(existingPost.title) : ''}"
            required
          />
          <div id="post-title-error" class="form-error" aria-live="polite"></div>
        </div>

        <div class="form-group">
          <label class="form-label" for="post-desc-input">설명</label>
          <textarea
            id="post-desc-input"
            class="textarea"
            maxlength="2000"
            placeholder="디자인 의도, 사용한 컬러, 영감 포인트를 자유롭게 적어주세요."
          >${isEdit ? escapeHtml(existingPost.description) : ''}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label" for="post-tags-input">태그 (쉼표로 구분)</label>
          <input
            type="text"
            id="post-tags-input"
            class="input"
            placeholder="예: branding, poster, mint, minimal"
            value="${isEdit && existingPost.tags?.length ? escapeHtml(existingPost.tags.join(', ')) : ''}"
          />
          <span class="form-hint">최대 10개까지 입력할 수 있습니다.</span>
        </div>

        <div class="form-group" style="flex-direction:row; align-items:center; gap:10px;">
          <input
            type="checkbox"
            id="post-public-checkbox"
            style="width:18px; height:18px;"
            ${initialPublic ? 'checked' : ''}
          />
          <label class="form-label" for="post-public-checkbox" style="margin:0;">
            Community 공개 피드에도 함께 게시하기 (해제 시 내 라이브러리에만 비공개 보관)
          </label>
        </div>

        <div id="post-upload-progress" style="display:none; margin-bottom:14px;" class="alert-banner alert-banner--info"></div>

        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px;">
          <button type="button" class="btn btn--secondary" data-modal-close="true">취소</button>
          <button type="submit" id="post-submit-btn" class="btn btn--primary">
            ${isEdit ? '수정 내용 저장' : '업로드 완료'}
          </button>
        </div>
      </form>
    `,
    onMount(modalBody) {
      const form = modalBody.querySelector('#post-editor-form');
      const fileInput = modalBody.querySelector('#post-image-input');
      const fileError = modalBody.querySelector('#post-image-error');
      const titleInput = modalBody.querySelector('#post-title-input');
      const titleError = modalBody.querySelector('#post-title-error');
      const descInput = modalBody.querySelector('#post-desc-input');
      const tagsInput = modalBody.querySelector('#post-tags-input');
      const publicCheckbox = modalBody.querySelector('#post-public-checkbox');
      const previewWrap = modalBody.querySelector('#post-image-preview-wrap');
      const previewImg = modalBody.querySelector('#post-image-preview');
      const progressEl = modalBody.querySelector('#post-upload-progress');
      const alertEl = modalBody.querySelector('#post-form-alert');
      const submitBtn = modalBody.querySelector('#post-submit-btn');

      let previewObjectUrl = null;

      fileInput.addEventListener('change', () => {
        fileError.textContent = '';
        const file = fileInput.files?.[0];
        if (!file) return;

        const check = validateImageFile(file);
        if (!check.valid) {
          fileError.textContent = check.error;
          fileInput.value = '';
          return;
        }
        if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = URL.createObjectURL(file);
        previewImg.src = previewObjectUrl;
        previewWrap.style.display = 'block';
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        fileError.textContent = '';
        titleError.textContent = '';
        alertEl.innerHTML = '';

        const title = titleInput.value.trim();
        if (!title) {
          titleError.textContent = '제목을 입력해주세요.';
          titleInput.focus();
          return;
        }

        const selectedFile = fileInput.files?.[0] || null;
        if (!isEdit && !selectedFile) {
          fileError.textContent = '업로드할 이미지 파일을 선택해주세요.';
          fileInput.focus();
          return;
        }
        if (selectedFile) {
          const check = validateImageFile(selectedFile);
          if (!check.valid) {
            fileError.textContent = check.error;
            return;
          }
        }

        const tags = parseTagsInput(tagsInput.value);
        const isPublic = publicCheckbox.checked;

        submitBtn.disabled = true;
        progressEl.style.display = 'block';
        progressEl.textContent = '처리를 준비하고 있습니다...';

        try {
          if (isEdit) {
            await updateDesignPost({
              postId: existingPost.id,
              userId: auth.user.id,
              title,
              description: descInput.value,
              tags,
              isPublic,
              previousImagePath: existingPost.image_path,
              newImageFile: selectedFile,
              onProgress: (msg) => {
                progressEl.textContent = msg;
              },
            });
            showToast('디자인 정보가 수정되었습니다.', 'success');
          } else {
            await createDesignPost({
              userId: auth.user.id,
              title,
              description: descInput.value,
              tags,
              isPublic,
              imageFile: selectedFile,
              onProgress: (msg) => {
                progressEl.textContent = msg;
              },
            });
            showToast('새 디자인이 등록되었습니다.', 'success');
          }

          if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
          closeModal();
          onSaved?.();
        } catch (err) {
          progressEl.style.display = 'none';
          alertEl.innerHTML = `<div class="alert-banner alert-banner--error">${escapeHtml(err.message)}</div>`;
          submitBtn.disabled = false;
        }
      });
    },
  });
}

export function openPostDetailModal({ postId, onChanged }) {
  openModal({
    title: '작품 상세 보기',
    contentHtml: `
      <div id="post-detail-inner" class="status-box" style="border:none;">
        <div class="spinner" aria-hidden="true"></div>
        <p style="margin-top:10px; margin-bottom:0;">작품 정보를 불러오는 중입니다...</p>
      </div>
    `,
    async onMount(modalBody) {
      const container = modalBody.querySelector('#post-detail-inner');

      async function loadAndRender() {
        const auth = getAuthState();
        const currentUserId = auth.user?.id || null;

        try {
          const post = await fetchPostDetail(postId, currentUserId);
          const isOwner = Boolean(currentUserId && currentUserId === post.user_id);

          container.className = '';
          container.style.textAlign = 'left';
          container.innerHTML = `
            <div style="background:var(--surface-muted); border-radius:var(--radius-md); overflow:hidden; border:1px solid var(--border-subtle); margin-bottom:20px;">
              <img
                src="${escapeHtml(post.imageUrl)}"
                alt="${escapeHtml(post.title)}"
                style="width:100%; max-height:440px; object-fit:contain; margin:0 auto;"
              />
            </div>

            <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
              <div>
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
                  <span class="badge ${post.is_public ? 'badge--mint' : ''}">
                    ${post.is_public ? 'Community 공개' : 'My Library 비공개'}
                  </span>
                  <span style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(formatDateTime(post.created_at))}</span>
                </div>
                <h3 style="font-size:1.4rem; margin-bottom:4px;">${escapeHtml(post.title)}</h3>
                <a
                  href="#/profile?id=${encodeURIComponent(post.author.id)}"
                  data-close-on-nav="true"
                  style="font-size:0.9rem; font-weight:700; color:var(--color-sky-strong);"
                >
                  작성자: ${escapeHtml(post.author.username)} →
                </a>
              </div>

              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <button
                  type="button"
                  id="detail-like-btn"
                  class="like-btn ${post.likedByMe ? 'is-liked' : ''}"
                  aria-pressed="${post.likedByMe ? 'true' : 'false'}"
                >
                  <span>${post.likedByMe ? '♥' : '♡'}</span>
                  <span>좋아요 ${post.likeCount}</span>
                </button>
                ${
                  isOwner
                    ? `
                      <button type="button" id="detail-edit-btn" class="btn btn--secondary btn--sm">수정</button>
                      <button type="button" id="detail-delete-btn" class="btn btn--danger btn--sm">삭제</button>
                    `
                    : ''
                }
              </div>
            </div>

            ${
              post.description
                ? `<p style="white-space:pre-wrap; color:var(--text-primary); margin-bottom:14px;">${escapeHtml(post.description)}</p>`
                : ''
            }

            ${
              post.tags.length > 0
                ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:20px;">
                    ${post.tags.map((tag) => `<span class="badge">#${escapeHtml(tag)}</span>`).join('')}
                   </div>`
                : ''
            }

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:20px 0;" />

            <section aria-label="댓글 영역">
              <h4 style="font-size:1rem; margin-bottom:12px;">댓글 (${post.commentsList.length})</h4>

              ${
                currentUserId
                  ? `
                    <form id="detail-comment-form" style="display:flex; gap:8px; align-items:flex-start; flex-wrap:wrap;">
                      <label for="detail-comment-input" class="sr-only">댓글 입력</label>
                      <input
                        type="text"
                        id="detail-comment-input"
                        class="input"
                        style="flex:1 1 220px;"
                        maxlength="1000"
                        placeholder="작품에 대한 피드백이나 응원을 남겨보세요."
                      />
                      <button type="submit" id="detail-comment-submit" class="btn btn--primary">댓글 등록</button>
                    </form>
                    <div id="detail-comment-error" class="form-error" style="margin-top:6px;"></div>
                  `
                  : `
                    <div class="status-box status-box--notice" style="padding:12px 16px;">
                      댓글과 좋아요는 로그인 후 이용할 수 있습니다.
                      <a href="#/login" data-close-on-nav="true" style="font-weight:800; text-decoration:underline; margin-left:6px;">로그인하기</a>
                    </div>
                  `
              }

              <div class="comment-list">
                ${
                  post.commentsList.length === 0
                    ? `<p style="color:var(--text-muted); font-size:0.9rem; margin:8px 0 0;">아직 작성된 댓글이 없습니다.</p>`
                    : post.commentsList
                        .map((comment) => {
                          const canDeleteComment = Boolean(currentUserId && currentUserId === comment.user_id);
                          return `
                            <div class="comment-item">
                              <div class="comment-item__head">
                                <div>
                                  <a
                                    href="#/profile?id=${encodeURIComponent(comment.author.id)}"
                                    data-close-on-nav="true"
                                    style="font-weight:800;"
                                  >${escapeHtml(comment.author.username)}</a>
                                  <span style="color:var(--text-muted); margin-left:8px;">${escapeHtml(formatDateTime(comment.created_at))}</span>
                                </div>
                                ${
                                  canDeleteComment
                                    ? `<button type="button" class="btn btn--danger btn--sm" data-delete-comment="${escapeHtml(comment.id)}" style="padding:3px 9px; font-size:0.76rem;">삭제</button>`
                                    : ''
                                }
                              </div>
                              <p style="margin:0; white-space:pre-wrap; font-size:0.93rem;">${escapeHtml(comment.content)}</p>
                            </div>
                          `;
                        })
                        .join('')
                }
              </div>
            </section>
          `;

          container.querySelectorAll('[data-close-on-nav]').forEach((link) => {
            link.addEventListener('click', () => closeModal());
          });

          const likeBtn = container.querySelector('#detail-like-btn');
          likeBtn?.addEventListener('click', async () => {
            if (!currentUserId) {
              showToast('좋아요는 로그인한 사용자만 누를 수 있습니다.', 'error');
              closeModal();
              window.location.hash = '#/login';
              return;
            }
            likeBtn.disabled = true;
            try {
              await togglePostLike({
                postId: post.id,
                userId: currentUserId,
                currentlyLiked: post.likedByMe,
              });
              onChanged?.();
              await loadAndRender();
            } catch (err) {
              showToast(err.message, 'error');
              likeBtn.disabled = false;
            }
          });

          const editBtn = container.querySelector('#detail-edit-btn');
          editBtn?.addEventListener('click', () => {
            openPostFormModal({
              mode: 'edit',
              existingPost: post,
              defaultPublic: post.is_public,
              onSaved: () => {
                onChanged?.();
              },
            });
          });

          const deleteBtn = container.querySelector('#detail-delete-btn');
          deleteBtn?.addEventListener('click', async () => {
            const confirmed = window.confirm('정말 이 디자인/게시물을 삭제하시겠습니까? 삭제된 파일은 복구할 수 없습니다.');
            if (!confirmed) return;
            deleteBtn.disabled = true;
            try {
              await deleteDesignPost({
                postId: post.id,
                userId: currentUserId,
                imagePath: post.image_path,
              });
              showToast('삭제되었습니다.', 'success');
              closeModal();
              onChanged?.();
            } catch (err) {
              showToast(err.message, 'error');
              deleteBtn.disabled = false;
            }
          });

          const commentForm = container.querySelector('#detail-comment-form');
          const commentInput = container.querySelector('#detail-comment-input');
          const commentErr = container.querySelector('#detail-comment-error');
          const commentSubmit = container.querySelector('#detail-comment-submit');

          commentForm?.addEventListener('submit', async (event) => {
            event.preventDefault();
            commentErr.textContent = '';
            const content = commentInput.value.trim();
            if (!content) {
              commentErr.textContent = '빈 댓글은 등록할 수 없습니다. 내용을 입력해주세요.';
              commentInput.focus();
              return;
            }
            commentSubmit.disabled = true;
            try {
              await createPostComment({
                postId: post.id,
                userId: currentUserId,
                content,
              });
              commentInput.value = '';
              onChanged?.();
              await loadAndRender();
            } catch (err) {
              commentErr.textContent = err.message;
              commentSubmit.disabled = false;
            }
          });

          container.querySelectorAll('[data-delete-comment]').forEach((delBtn) => {
            delBtn.addEventListener('click', async () => {
              const commentId = delBtn.getAttribute('data-delete-comment');
              if (!commentId) return;
              delBtn.disabled = true;
              try {
                await deletePostComment({ commentId, userId: currentUserId });
                showToast('댓글이 삭제되었습니다.', 'success');
                onChanged?.();
                await loadAndRender();
              } catch (err) {
                showToast(err.message, 'error');
                delBtn.disabled = false;
              }
            });
          });
        } catch (err) {
          container.className = 'status-box status-box--error';
          container.innerHTML = `
            <p style="font-weight:700; margin-bottom:12px;">${escapeHtml(err.message)}</p>
            <button type="button" id="detail-retry-btn" class="btn btn--secondary btn--sm">다시 시도</button>
          `;
          container.querySelector('#detail-retry-btn')?.addEventListener('click', loadAndRender);
        }
      }

      await loadAndRender();
    },
  });
}

