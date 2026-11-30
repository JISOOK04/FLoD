import { escapeHtml, showToast } from '../utils/dom.js';
import { getAuthState, clearRecoveryMode } from '../lib/supabase.js';
import { signInUser, signUpUser, requestPasswordReset, updateUserPassword } from '../lib/api.js';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function renderAuthPage(container, mode = 'login', queryParams = new URLSearchParams()) {
  const auth = getAuthState();
  const redirectTarget = queryParams.get('redirect') || '/';

  // If already logged in and not in password recovery mode, offer quick navigation
  if (auth.user && mode !== 'reset-password') {
    window.location.hash = `#${redirectTarget.startsWith('/') ? redirectTarget : `/${redirectTarget}`}`;
    return;
  }

  if (mode === 'reset-password') {
    renderPasswordResetView(container, auth.recoveryMode);
    return;
  }

  const isSignup = mode === 'signup';
  const redirectParamStr = queryParams.get('redirect') ? `?redirect=${encodeURIComponent(queryParams.get('redirect'))}` : '';

  container.innerHTML = `
    <div class="container" style="padding-top:48px;">
      <div class="card" style="max-width:480px; margin:0 auto;">
        <div class="card__body" style="padding:32px 28px;">
          <div style="text-align:center; margin-bottom:24px;">
            <span class="badge badge--mint" style="margin-bottom:8px;">FLoD Account</span>
            <h1 style="font-size:1.6rem; margin-bottom:6px;">
              ${isSignup ? '크리에이터 회원가입' : '워크스페이스 로그인'}
            </h1>
            <p style="font-size:0.9rem; color:var(--text-secondary); margin:0;">
              ${isSignup ? '계정을 만들고 나만의 디자인 라이브러리와 커뮤니티를 시작하세요.' : '로그인하여 저장한 디자인과 커뮤니티 활동을 이어가세요.'}
            </p>
          </div>

          <div class="tab-bar" style="display:grid; grid-template-columns:1fr 1fr; margin-bottom:22px;">
            <a href="#/login${redirectParamStr}" class="tab-btn ${!isSignup ? 'is-active' : ''}" style="text-align:center;">로그인</a>
            <a href="#/signup${redirectParamStr}" class="tab-btn ${isSignup ? 'is-active' : ''}" style="text-align:center;">회원가입</a>
          </div>

          <div id="auth-form-alert" aria-live="polite"></div>

          <form id="auth-main-form" novalidate>
            ${
              isSignup
                ? `
                  <div class="form-group">
                    <label class="form-label" for="auth-username">닉네임 *</label>
                    <input
                      type="text"
                      id="auth-username"
                      class="input"
                      maxlength="40"
                      placeholder="커뮤니티에 표시할 이름 (예: flod_designer)"
                      autocomplete="nickname"
                      required
                    />
                    <div id="err-username" class="form-error"></div>
                  </div>
                `
                : ''
            }

            <div class="form-group">
              <label class="form-label" for="auth-email">이메일 주소 *</label>
              <input
                type="email"
                id="auth-email"
                class="input"
                placeholder="name@example.com"
                autocomplete="email"
                required
              />
              <div id="err-email" class="form-error"></div>
            </div>

            <div class="form-group">
              <label class="form-label" for="auth-password">비밀번호 *</label>
              <input
                type="password"
                id="auth-password"
                class="input"
                placeholder="${isSignup ? '6자 이상 입력해주세요' : '비밀번호 입력'}"
                autocomplete="${isSignup ? 'new-password' : 'current-password'}"
                required
              />
              <div id="err-password" class="form-error"></div>
            </div>

            ${
              isSignup
                ? `
                  <div class="form-group">
                    <label class="form-label" for="auth-password-confirm">비밀번호 확인 *</label>
                    <input
                      type="password"
                      id="auth-password-confirm"
                      class="input"
                      placeholder="비밀번호를 한 번 더 입력해주세요"
                      autocomplete="new-password"
                      required
                    />
                    <div id="err-password-confirm" class="form-error"></div>
                  </div>
                `
                : ''
            }

            <button type="submit" id="auth-submit-btn" class="btn btn--primary" style="width:100%; margin-top:6px; padding:12px;">
              ${isSignup ? '회원가입 완료하기' : '로그인하기'}
            </button>
          </form>

          ${
            !isSignup
              ? `
                <div style="margin-top:16px; text-align:center;">
                  <a href="#/reset-password" style="font-size:0.86rem; color:var(--text-secondary); text-decoration:underline;">
                    비밀번호를 잊으셨나요? 재설정 링크 요청
                  </a>
                </div>
              `
              : ''
          }
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#auth-main-form');
  const alertEl = container.querySelector('#auth-form-alert');
  const submitBtn = container.querySelector('#auth-submit-btn');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertEl.innerHTML = '';
    container.querySelectorAll('.form-error').forEach((el) => {
      el.textContent = '';
    });

    const emailInput = container.querySelector('#auth-email');
    const passwordInput = container.querySelector('#auth-password');
    const usernameInput = container.querySelector('#auth-username');
    const confirmInput = container.querySelector('#auth-password-confirm');

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let hasError = false;

    if (isSignup) {
      const username = usernameInput.value.trim();
      if (!username) {
        container.querySelector('#err-username').textContent = '닉네임을 입력해주세요.';
        hasError = true;
      }
    }

    if (!email || !isValidEmail(email)) {
      container.querySelector('#err-email').textContent = '유효한 이메일 주소를 입력해주세요.';
      hasError = true;
    }

    if (!password || password.length < 6) {
      container.querySelector('#err-password').textContent = '비밀번호는 최소 6자 이상이어야 합니다.';
      hasError = true;
    }

    if (isSignup && confirmInput && password !== confirmInput.value) {
      container.querySelector('#err-password-confirm').textContent = '비밀번호와 비밀번호 확인이 일치하지 않습니다.';
      hasError = true;
    }

    if (hasError) return;

    submitBtn.disabled = true;
    submitBtn.textContent = isSignup ? '가입 처리 중...' : '로그인 중...';

    try {
      if (isSignup) {
        const result = await signUpUser({
          email,
          password,
          username: usernameInput.value.trim(),
        });

        if (result.needsEmailConfirmation) {
          alertEl.innerHTML = `
            <div class="alert-banner alert-banner--success">
              회원가입 요청이 접수되었습니다. 입력하신 이메일(<strong>${escapeHtml(email)}</strong>)의 인증 링크를 확인한 뒤 로그인해주세요.
            </div>
          `;
          form.reset();
          submitBtn.disabled = false;
          submitBtn.textContent = '회원가입 완료하기';
          return;
        }

        showToast('회원가입 및 로그인이 완료되었습니다!', 'success');
        window.location.hash = `#${redirectTarget.startsWith('/') ? redirectTarget : `/${redirectTarget}`}`;
      } else {
        await signInUser({ email, password });
        showToast('환영합니다! 로그인되었습니다.', 'success');
        window.location.hash = `#${redirectTarget.startsWith('/') ? redirectTarget : `/${redirectTarget}`}`;
      }
    } catch (err) {
      alertEl.innerHTML = `<div class="alert-banner alert-banner--error">${escapeHtml(err.message)}</div>`;
      submitBtn.disabled = false;
      submitBtn.textContent = isSignup ? '회원가입 완료하기' : '로그인하기';
    }
  });
}

function renderPasswordResetView(container, isRecoverySession) {
  container.innerHTML = `
    <div class="container" style="padding-top:48px;">
      <div class="card" style="max-width:480px; margin:0 auto;">
        <div class="card__body" style="padding:32px 28px;">
          <span class="badge badge--sky" style="margin-bottom:8px;">Password Recovery</span>
          <h1 style="font-size:1.5rem; margin-bottom:8px;">
            ${isRecoverySession ? '새 비밀번호 설정' : '비밀번호 재설정 메일 요청'}
          </h1>
          <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:20px;">
            ${
              isRecoverySession
                ? '사용하실 새로운 비밀번호(6자 이상)를 입력해주세요.'
                : '가입하신 이메일 주소를 입력하시면 Supabase Auth를 통해 비밀번호 재설정 링크를 발송합니다. (Supabase 대시보드의 Redirect URLs 등록 필요)'
            }
          </p>

          <div id="reset-alert"></div>

          ${
            isRecoverySession
              ? `
                <form id="new-password-form" novalidate>
                  <div class="form-group">
                    <label class="form-label" for="new-pw-input">새 비밀번호 *</label>
                    <input type="password" id="new-pw-input" class="input" placeholder="6자 이상 입력" required />
                    <div id="new-pw-error" class="form-error"></div>
                  </div>
                  <button type="submit" id="new-pw-btn" class="btn btn--primary" style="width:100%;">비밀번호 변경 저장</button>
                </form>
              `
              : `
                <form id="reset-email-form" novalidate>
                  <div class="form-group">
                    <label class="form-label" for="reset-email-input">가입 이메일 주소 *</label>
                    <input type="email" id="reset-email-input" class="input" placeholder="name@example.com" required />
                    <div id="reset-email-error" class="form-error"></div>
                  </div>
                  <button type="submit" id="reset-email-btn" class="btn btn--primary" style="width:100%;">재설정 링크 보내기</button>
                </form>
              `
          }

          <div style="margin-top:18px; text-align:center;">
            <a href="#/login" style="font-size:0.88rem; color:var(--text-secondary); font-weight:700;">← 로그인 화면으로 돌아가기</a>
          </div>
        </div>
      </div>
    </div>
  `;

  const alertEl = container.querySelector('#reset-alert');

  if (isRecoverySession) {
    const form = container.querySelector('#new-password-form');
    const pwInput = container.querySelector('#new-pw-input');
    const pwError = container.querySelector('#new-pw-error');
    const btn = container.querySelector('#new-pw-btn');

    form?.addEventListener('submit', async (event) => {
      event.preventDefault();
      pwError.textContent = '';
      alertEl.innerHTML = '';

      if (!pwInput.value || pwInput.value.length < 6) {
        pwError.textContent = '비밀번호는 최소 6자 이상 입력해주세요.';
        return;
      }

      btn.disabled = true;
      try {
        await updateUserPassword(pwInput.value);
        clearRecoveryMode();
        showToast('새 비밀번호로 변경되었습니다.', 'success');
        window.location.hash = '#/profile';
      } catch (err) {
        alertEl.innerHTML = `<div class="alert-banner alert-banner--error">${escapeHtml(err.message)}</div>`;
        btn.disabled = false;
      }
    });
  } else {
    const form = container.querySelector('#reset-email-form');
    const emailInput = container.querySelector('#reset-email-input');
    const emailError = container.querySelector('#reset-email-error');
    const btn = container.querySelector('#reset-email-btn');

    form?.addEventListener('submit', async (event) => {
      event.preventDefault();
      emailError.textContent = '';
      alertEl.innerHTML = '';

      const email = emailInput.value.trim();
      if (!email || !isValidEmail(email)) {
        emailError.textContent = '올바른 이메일 주소를 입력해주세요.';
        return;
      }

      btn.disabled = true;
      try {
        await requestPasswordReset(email);
        alertEl.innerHTML = `
          <div class="alert-banner alert-banner--success">
            재설정 안내 메일을 요청했습니다. 메일함을 확인해주세요.
          </div>
        `;
      } catch (err) {
        alertEl.innerHTML = `<div class="alert-banner alert-banner--error">${escapeHtml(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    });
  }
}

