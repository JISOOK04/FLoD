import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
export const SUPABASE_PUBLISHABLE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Formats Supabase / network errors clearly without masking real failures
 */
export function formatSupabaseError(error, fallbackMessage = '요청을 처리하는 중 오류가 발생했습니다.') {
  if (!isSupabaseConfigured) {
    return '환경 변수(VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY)가 설정되지 않았습니다.';
  }
  if (!error) return fallbackMessage;

  const raw = String(error.message || error.error_description || error);
  const lower = raw.toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
    return `Supabase 서버(${SUPABASE_URL})에 연결할 수 없습니다. 프로젝트 URL 활성화 상태 또는 네트워크 연결을 확인해주세요.`;
  }
  if (lower.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return '이미 가입된 이메일 주소입니다. 로그인하거나 다른 이메일을 사용해주세요.';
  }
  if (lower.includes('email not confirmed')) {
    return '이메일 인증이 완료되지 않았습니다. 수신함의 인증 링크를 먼저 확인해주세요.';
  }
  if (lower.includes('row-level security') || error.code === '42501') {
    return '권한이 없는 작업입니다. 본인 소유의 데이터만 변경할 수 있습니다.';
  }
  if (error.code === '23505') {
    return '이미 처리된 요청입니다. (중복 데이터 방지)';
  }
  if (error.code === '42P01' || lower.includes('relation') && lower.includes('does not exist')) {
    return '데이터베이스 테이블이 아직 생성되지 않았습니다. supabase/schema.sql 스크립트를 실행해주세요.';
  }
  return raw || fallbackMessage;
}

// Reactive Auth Session Store
const authState = {
  initialized: false,
  session: null,
  user: null,
  profile: null,
  recoveryMode: false,
};

const listeners = new Set();

function notifyAuthListeners() {
  for (const listener of listeners) {
    try {
      listener({ ...authState });
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function getAuthState() {
  return { ...authState };
}

export function subscribeAuth(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export async function refreshCurrentProfile() {
  if (!supabase || !authState.user) {
    authState.profile = null;
    notifyAuthListeners();
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, bio, avatar_url, created_at, updated_at')
      .eq('id', authState.user.id)
      .maybeSingle();

    if (!error && data) {
      authState.profile = data;
      notifyAuthListeners();
      return data;
    }

    // Ensure profile exists if signup trigger hadn't run yet
    if (!error && !data) {
      const fallbackUsername =
        authState.user.user_metadata?.username ||
        (authState.user.email ? authState.user.email.split('@')[0] : 'creator');

      const { data: created } = await supabase
        .from('profiles')
        .upsert(
          {
            id: authState.user.id,
            username: String(fallbackUsername).slice(0, 40),
            bio: '',
          },
          { onConflict: 'id' }
        )
        .select('id, username, bio, avatar_url, created_at, updated_at')
        .maybeSingle();

      authState.profile = created || null;
      notifyAuthListeners();
      return authState.profile;
    }
  } catch {
    // Keep existing profile state on transient failure
  }
  return authState.profile;
}

export async function initAuthSession() {
  if (!supabase) {
    authState.initialized = true;
    notifyAuthListeners();
    return getAuthState();
  }

  try {
    const { data } = await supabase.auth.getSession();
    authState.session = data?.session || null;
    authState.user = data?.session?.user || null;
    if (authState.user) {
      await refreshCurrentProfile();
    }
  } catch {
    authState.session = null;
    authState.user = null;
  } finally {
    authState.initialized = true;
    notifyAuthListeners();
  }

  supabase.auth.onAuthStateChange(async (event, session) => {
    authState.session = session || null;
    authState.user = session?.user || null;
    if (event === 'PASSWORD_RECOVERY') {
      authState.recoveryMode = true;
      window.location.hash = '#/reset-password';
    }
    if (authState.user) {
      await refreshCurrentProfile();
    } else {
      authState.profile = null;
      notifyAuthListeners();
    }
  });

  return getAuthState();
}

export function clearRecoveryMode() {
  authState.recoveryMode = false;
  notifyAuthListeners();
}

