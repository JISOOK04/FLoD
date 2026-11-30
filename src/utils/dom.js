import { ALLOWED_IMAGE_MIMES, ALLOWED_IMAGE_EXTENSIONS, MAX_UPLOAD_BYTES } from './constants.js';

/**
 * Safely escape HTML characters to prevent XSS in user-supplied content
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatDateTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function parseTagsInput(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set();
  const result = [];
  for (const part of raw.split(/[,\n#]+/)) {
    const clean = part.trim().toLowerCase();
    if (clean && !seen.has(clean) && result.length < 10) {
      seen.add(clean);
      result.push(clean.slice(0, 24));
    }
  }
  return result;
}

export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: '업로드할 이미지 파일을 선택해주세요.' };
  }
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.includes(file.type) || !ALLOWED_IMAGE_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: '허용되지 않는 파일 형식입니다. JPG, PNG, WebP 이미지만 업로드할 수 있습니다. (SVG 제외)',
    };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: '파일 크기는 최대 5MB 이하만 업로드할 수 있습니다.',
    };
  }
  return { valid: true, ext: ext === 'jpeg' ? 'jpg' : ext };
}

export function showToast(message, type = 'default') {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast--error' : type === 'success' ? 'toast--success' : ''}`;
  toast.textContent = message;
  root.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3000);
}

export async function copyHexToClipboard(hexValue) {
  const normalized = String(hexValue || '').trim().toUpperCase();
  if (!normalized) return false;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(normalized);
    } else {
      const temp = document.createElement('textarea');
      temp.value = normalized;
      temp.setAttribute('readonly', '');
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
    }
    showToast(`HEX 코드 복사 완료: ${normalized}`, 'success');
    return true;
  } catch {
    showToast(`복사에 실패했습니다. 직접 선택해 복사해주세요: ${normalized}`, 'error');
    return false;
  }
}

let activeKeydownHandler = null;

export function openModal({ title, contentHtml, onMount }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  closeModal();

  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop="true" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="modal">
        <div class="modal__header">
          <h2 class="modal__title">${escapeHtml(title)}</h2>
          <button type="button" class="btn btn--ghost btn--sm" data-modal-close="true" aria-label="모달 닫기">닫기 ✕</button>
        </div>
        <div class="modal__body" id="modal-body-container">
          ${contentHtml}
        </div>
      </div>
    </div>
  `;

  document.body.style.overflow = 'hidden';

  const backdrop = root.querySelector('[data-modal-backdrop]');
  backdrop?.addEventListener('click', (event) => {
    if (event.target === backdrop || event.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  activeKeydownHandler = (event) => {
    if (event.key === 'Escape') {
      closeModal();
    }
  };
  window.addEventListener('keydown', activeKeydownHandler);

  const bodyEl = document.getElementById('modal-body-container');
  if (typeof onMount === 'function' && bodyEl) {
    onMount(bodyEl);
  }
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) {
    root.innerHTML = '';
  }
  document.body.style.overflow = '';
  if (activeKeydownHandler) {
    window.removeEventListener('keydown', activeKeydownHandler);
    activeKeydownHandler = null;
  }
}

