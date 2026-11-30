import {
  supabase,
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  isSupabaseConfigured,
  formatSupabaseError,
  refreshCurrentProfile,
} from './supabase.js';
import { STORAGE_BUCKETS } from '../utils/constants.js';
import { validateImageFile } from '../utils/dom.js';

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase 설정이 누락되었습니다. .env.local 설정을 확인해주세요.');
  }
}

export function getStoragePublicUrl(bucket, path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (!supabase) return '';
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl || '';
}

/* ==========================================================================
   Authentication (Section 4.10)
   ========================================================================== */

export async function signUpUser({ email, password, username }) {
  ensureSupabase();
  const cleanUsername = String(username || '').trim();
  const redirectUrl = `${window.location.origin}${window.location.pathname}#/`;

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: redirectUrl,
      data: {
        username: cleanUsername,
      },
    },
  });

  if (error) {
    throw new Error(formatSupabaseError(error, '회원가입에 실패했습니다.'));
  }

  // Supabase returns empty identities array if email is already registered when email enumeration protection is active
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('이미 가입된 이메일 주소입니다. 로그인 페이지를 이용해주세요.');
  }

  if (data?.session && data?.user) {
    await supabase.from('profiles').upsert(
      {
        id: data.user.id,
        username: cleanUsername || email.split('@')[0],
      },
      { onConflict: 'id' }
    );
    await refreshCurrentProfile();
  }

  return {
    user: data?.user || null,
    session: data?.session || null,
    needsEmailConfirmation: Boolean(data?.user && !data?.session),
  };
}

export async function signInUser({ email, password }) {
  ensureSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(formatSupabaseError(error, '로그인에 실패했습니다.'));
  }

  await refreshCurrentProfile();
  return data;
}

export async function signOutUser() {
  ensureSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(formatSupabaseError(error, '로그아웃 처리 중 오류가 발생했습니다.'));
  }
}

export async function requestPasswordReset(email) {
  ensureSupabase();
  const redirectTo = `${window.location.origin}${window.location.pathname}#/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) {
    throw new Error(formatSupabaseError(error, '비밀번호 재설정 메일 발송에 실패했습니다.'));
  }
}

export async function updateUserPassword(newPassword) {
  ensureSupabase();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(formatSupabaseError(error, '비밀번호 변경에 실패했습니다.'));
  }
}

/* ==========================================================================
   Profiles & Avatars (Section 4.9)
   ========================================================================== */

export async function fetchProfileById(userId) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, bio, avatar_url, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error, '프로필 정보를 불러오지 못했습니다.'));
  }
  return data;
}

export async function updateMyProfile({ userId, username, bio, avatarFile, currentAvatarUrl }) {
  ensureSupabase();
  let nextAvatarUrl = currentAvatarUrl || null;

  if (avatarFile) {
    const check = validateImageFile(avatarFile);
    if (!check.valid) throw new Error(check.error);

    const filePath = `${userId}/avatar_${Date.now()}.${check.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.AVATARS)
      .upload(filePath, avatarFile, {
        cacheControl: '3600',
        upsert: true,
        contentType: avatarFile.type,
      });

    if (uploadError) {
      throw new Error(formatSupabaseError(uploadError, '프로필 이미지 업로드에 실패했습니다.'));
    }

    nextAvatarUrl = getStoragePublicUrl(STORAGE_BUCKETS.AVATARS, filePath);
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        username: username.trim(),
        bio: bio.trim(),
        avatar_url: nextAvatarUrl,
      },
      { onConflict: 'id' }
    )
    .select('id, username, bio, avatar_url, created_at, updated_at')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, '프로필 수정에 실패했습니다.'));
  }

  await refreshCurrentProfile();
  return data;
}

/* ==========================================================================
   Posts, Community Feed & My Library (Section 4.7 & Section 4.8)
   ========================================================================== */

const POST_SELECT_FIELDS = `
  id,
  user_id,
  title,
  description,
  image_path,
  tags,
  is_public,
  created_at,
  updated_at,
  profiles:posts_user_id_fkey ( id, username, avatar_url ),
  likes ( id, user_id ),
  comments ( id )
`;

function mapPostRecord(row, currentUserId = null) {
  const likesArr = Array.isArray(row.likes) ? row.likes : [];
  const commentsArr = Array.isArray(row.comments) ? row.comments : [];
  const likedByMe = Boolean(currentUserId && likesArr.some((l) => l.user_id === currentUserId));

  return {
    ...row,
    tags: Array.isArray(row.tags) ? row.tags : [],
    imageUrl: getStoragePublicUrl(STORAGE_BUCKETS.DESIGNS, row.image_path),
    author: row.profiles || { id: row.user_id, username: 'Creator', avatar_url: null },
    likeCount: likesArr.length,
    commentCount: commentsArr.length,
    likedByMe,
  };
}

export async function fetchCommunityPosts({ limit = 40, currentUserId = null } = {}) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('posts')
    .select(POST_SELECT_FIELDS)
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(formatSupabaseError(error, '커뮤니티 피드를 불러오지 못했습니다.'));
  }

  return (data || []).map((row) => mapPostRecord(row, currentUserId));
}

export async function fetchUserPosts({ targetUserId, includePrivate = false, currentUserId = null }) {
  ensureSupabase();
  let query = supabase
    .from('posts')
    .select(POST_SELECT_FIELDS)
    .eq('user_id', targetUserId)
    .order('created_at', { ascending: false });

  if (!includePrivate) {
    query = query.eq('is_public', true);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(formatSupabaseError(error, '디자인 목록을 불러오지 못했습니다.'));
  }

  return (data || []).map((row) => mapPostRecord(row, currentUserId));
}

export async function fetchPostDetail(postId, currentUserId = null) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('posts')
    .select(`
      id,
      user_id,
      title,
      description,
      image_path,
      tags,
      is_public,
      created_at,
      updated_at,
      profiles:posts_user_id_fkey ( id, username, avatar_url ),
      likes ( id, user_id ),
      comments (
        id,
        post_id,
        user_id,
        content,
        created_at,
        profiles:comments_user_id_fkey ( id, username, avatar_url )
      )
    `)
    .eq('id', postId)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error, '게시물 상세 정보를 불러오지 못했습니다.'));
  }
  if (!data) {
    throw new Error('해당 게시물을 찾을 수 없거나 열람 권한이 없습니다.');
  }

  const sortedComments = Array.isArray(data.comments)
    ? [...data.comments].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    : [];

  return {
    ...mapPostRecord(data, currentUserId),
    commentsList: sortedComments.map((c) => ({
      ...c,
      author: c.profiles || { id: c.user_id, username: 'Creator', avatar_url: null },
    })),
  };
}

export async function createDesignPost({
  userId,
  title,
  description,
  tags,
  isPublic = true,
  imageFile,
  onProgress,
}) {
  ensureSupabase();
  const validation = validateImageFile(imageFile);
  if (!validation.valid) throw new Error(validation.error);

  onProgress?.('이미지를 Storage에 업로드하는 중...');
  const uniqueId = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `${userId}/${uniqueId}.${validation.ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.DESIGNS)
    .upload(storagePath, imageFile, {
      cacheControl: '3600',
      upsert: false,
      contentType: imageFile.type,
    });

  if (uploadError) {
    throw new Error(formatSupabaseError(uploadError, '디자인 이미지 업로드에 실패했습니다.'));
  }

  onProgress?.('게시물 정보를 저장하는 중...');
  const { data, error: insertError } = await supabase
    .from('posts')
    .insert({
      user_id: userId,
      title: title.trim(),
      description: description.trim(),
      image_path: storagePath,
      tags,
      is_public: Boolean(isPublic),
    })
    .select('id')
    .single();

  if (insertError) {
    // Roll back orphan storage file on DB insert failure
    await supabase.storage.from(STORAGE_BUCKETS.DESIGNS).remove([storagePath]);
    throw new Error(formatSupabaseError(insertError, '디자인 등록에 실패했습니다.'));
  }

  return data;
}

export async function updateDesignPost({
  postId,
  userId,
  title,
  description,
  tags,
  isPublic,
  previousImagePath,
  newImageFile = null,
  onProgress,
}) {
  ensureSupabase();
  let nextImagePath = previousImagePath;

  if (newImageFile) {
    const validation = validateImageFile(newImageFile);
    if (!validation.valid) throw new Error(validation.error);

    onProgress?.('새 이미지를 업로드하는 중...');
    const uniqueId = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    nextImagePath = `${userId}/${uniqueId}.${validation.ext}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.DESIGNS)
      .upload(nextImagePath, newImageFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: newImageFile.type,
      });

    if (uploadError) {
      throw new Error(formatSupabaseError(uploadError, '새 이미지 업로드에 실패했습니다.'));
    }
  }

  onProgress?.('변경 사항을 저장하는 중...');
  const { data, error } = await supabase
    .from('posts')
    .update({
      title: title.trim(),
      description: description.trim(),
      tags,
      image_path: nextImagePath,
      is_public: Boolean(isPublic),
    })
    .eq('id', postId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    if (newImageFile && nextImagePath !== previousImagePath) {
      await supabase.storage.from(STORAGE_BUCKETS.DESIGNS).remove([nextImagePath]);
    }
    throw new Error(formatSupabaseError(error, '수정에 실패했습니다.'));
  }
  if (!data) {
    throw new Error('수정 권한이 없거나 게시물이 존재하지 않습니다.');
  }

  if (newImageFile && previousImagePath && previousImagePath !== nextImagePath) {
    await supabase.storage.from(STORAGE_BUCKETS.DESIGNS).remove([previousImagePath]);
  }

  return data;
}

export async function deleteDesignPost({ postId, userId, imagePath }) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)
    .eq('user_id', userId)
    .select('id');

  if (error) {
    throw new Error(formatSupabaseError(error, '삭제에 실패했습니다.'));
  }
  if (!data || data.length === 0) {
    throw new Error('삭제 권한이 없거나 이미 삭제된 항목입니다.');
  }

  if (imagePath && !imagePath.startsWith('http')) {
    await supabase.storage.from(STORAGE_BUCKETS.DESIGNS).remove([imagePath]);
  }
}

/* ==========================================================================
   Likes & Comments (Section 4.7)
   ========================================================================== */

export async function togglePostLike({ postId, userId, currentlyLiked }) {
  ensureSupabase();
  if (currentlyLiked) {
    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(formatSupabaseError(error, '좋아요 취소에 실패했습니다.'));
    }
    return { liked: false };
  }

  const { error } = await supabase.from('likes').insert({
    post_id: postId,
    user_id: userId,
  });

  if (error) {
    // Handle duplicate like constraint gracefully
    if (error.code === '23505') {
      return { liked: true };
    }
    throw new Error(formatSupabaseError(error, '좋아요 처리에 실패했습니다.'));
  }
  return { liked: true };
}

export async function createPostComment({ postId, userId, content }) {
  ensureSupabase();
  const clean = String(content || '').trim();
  if (!clean) {
    throw new Error('댓글 내용을 입력해주세요.');
  }
  if (clean.length > 1000) {
    throw new Error('댓글은 1000자 이하로 작성해주세요.');
  }

  const { data, error } = await supabase
    .from('comments')
    .insert({
      post_id: postId,
      user_id: userId,
      content: clean,
    })
    .select(`
      id,
      post_id,
      user_id,
      content,
      created_at,
      profiles:comments_user_id_fkey ( id, username, avatar_url )
    `)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, '댓글 등록에 실패했습니다.'));
  }

  return {
    ...data,
    author: data.profiles || { id: userId, username: 'Creator', avatar_url: null },
  };
}

export async function deletePostComment({ commentId, userId }) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', userId)
    .select('id');

  if (error) {
    throw new Error(formatSupabaseError(error, '댓글 삭제에 실패했습니다.'));
  }
  if (!data || data.length === 0) {
    throw new Error('본인이 작성한 댓글만 삭제할 수 있습니다.');
  }
}

/* ==========================================================================
   Pixabay Search via Supabase Edge Function (Section 6.3 & Section 7)
   NEVER calls Pixabay directly with an API key in frontend code!
   ========================================================================== */

const SESSION_CACHE_PREFIX = 'flod_pixabay_v1:';
const SESSION_CACHE_TTL_MS = 15 * 60 * 1000; // 15 min browser session cache

export async function searchPixabayResources({ q, imageType = 'all', page = 1, perPage = 24 }) {
  ensureSupabase();

  const cleanQuery = String(q || '').trim();
  if (!cleanQuery) {
    throw new Error('검색어를 입력해주세요.');
  }

  const cacheKey = `${SESSION_CACHE_PREFIX}${cleanQuery.toLowerCase()}|${imageType}|${page}|${perPage}`;
  try {
    const cachedRaw = window.sessionStorage.getItem(cacheKey);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && parsed.expiresAt > Date.now() && parsed.data) {
        return parsed.data;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const endpoint = new URL(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/pixabay-search`);
  endpoint.searchParams.set('q', cleanQuery);
  endpoint.searchParams.set('image_type', imageType);
  endpoint.searchParams.set('page', String(page));
  endpoint.searchParams.set('per_page', String(perPage));

  let response;
  try {
    response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        Accept: 'application/json',
      },
    });
  } catch {
    throw new Error(
      `Supabase Edge Function(${SUPABASE_URL}/functions/v1/pixabay-search)에 연결할 수 없습니다. Supabase 프로젝트 URL 및 pixabay-search 함수 배포 상태를 확인해주세요.`
    );
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Pixabay 중계 Edge Function(pixabay-search)이 아직 배포되지 않았습니다.');
    }
    if (response.status === 429) {
      throw new Error(body?.error || '검색 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.');
    }
    throw new Error(body?.error || `검색 요청 처리에 실패했습니다. (HTTP ${response.status})`);
  }

  try {
    window.sessionStorage.setItem(
      cacheKey,
      JSON.stringify({ expiresAt: Date.now() + SESSION_CACHE_TTL_MS, data: body })
    );
  } catch {
    // Ignore sessionStorage quota issues
  }

  return body;
}

