// Supabase Edge Function: pixabay-search
// Relays Pixabay API requests securely using Function Secret PIXABAY_API_KEY.
// Enforces parameter allowlists, 24-hour response caching per Pixabay API Terms,
// safe error forwarding, and stripped response payloads.

const ALLOWED_IMAGE_TYPES = new Set(['all', 'photo', 'illustration', 'vector']);
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours per Pixabay API caching guideline
const MAX_CACHE_ENTRIES = 200;

interface CachedEntry {
  expiresAt: number;
  payload: Record<string, unknown>;
}

const memoryCache = new Map<string, CachedEntry>();

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function classifyMediaType(rawType: unknown): 'photo' | 'illustration' | 'vector' {
  const value = typeof rawType === 'string' ? rawType.toLowerCase() : '';
  if (value.startsWith('vector')) return 'vector';
  if (value.includes('illustration')) return 'illustration';
  return 'photo';
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return jsonResponse(
      { error: '지원하지 않는 HTTP 메서드입니다. GET 또는 POST를 사용하세요.', code: 'METHOD_NOT_ALLOWED' },
      405
    );
  }

  const apiKey = Deno.env.get('PIXABAY_API_KEY');
  if (!apiKey) {
    return jsonResponse(
      {
        error: '서버의 PIXABAY_API_KEY 시크릿이 설정되지 않았습니다. Supabase Edge Function Secret을 등록해주세요.',
        code: 'MISSING_SECRET',
      },
      500
    );
  }

  let rawQuery = '';
  let rawImageType = 'all';
  let rawPage = '1';
  let rawPerPage = '24';

  try {
    const url = new URL(req.url);
    if (req.method === 'GET') {
      rawQuery = url.searchParams.get('q') ?? '';
      rawImageType = url.searchParams.get('image_type') ?? 'all';
      rawPage = url.searchParams.get('page') ?? '1';
      rawPerPage = url.searchParams.get('per_page') ?? '24';
    } else {
      const contentType = req.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const body = await req.json();
        rawQuery = typeof body?.q === 'string' ? body.q : '';
        rawImageType = typeof body?.image_type === 'string' ? body.image_type : 'all';
        rawPage = String(body?.page ?? '1');
        rawPerPage = String(body?.per_page ?? '24');
      } else {
        rawQuery = url.searchParams.get('q') ?? '';
        rawImageType = url.searchParams.get('image_type') ?? 'all';
        rawPage = url.searchParams.get('page') ?? '1';
        rawPerPage = url.searchParams.get('per_page') ?? '24';
      }
    }
  } catch {
    return jsonResponse(
      { error: '요청 본문 형식이 올바르지 않습니다.', code: 'INVALID_REQUEST_BODY' },
      400
    );
  }

  const q = rawQuery.trim();
  if (!q) {
    return jsonResponse(
      { error: '검색어(q)를 입력해주세요.', code: 'EMPTY_QUERY' },
      400
    );
  }
  if (q.length > 100) {
    return jsonResponse(
      { error: '검색어는 100자 이하로 입력해주세요.', code: 'QUERY_TOO_LONG' },
      400
    );
  }

  const imageType = rawImageType.trim().toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(imageType)) {
    return jsonResponse(
      {
        error: '유효하지 않은 검색 유형입니다. 허용 값: all, photo, illustration, vector',
        code: 'INVALID_IMAGE_TYPE',
      },
      400
    );
  }

  const page = Number.parseInt(rawPage, 10);
  if (!Number.isInteger(page) || page < 1 || page > 50) {
    return jsonResponse(
      { error: '페이지 번호(page)는 1에서 50 사이의 정수여야 합니다.', code: 'INVALID_PAGE' },
      400
    );
  }

  const perPage = Number.parseInt(rawPerPage, 10);
  if (!Number.isInteger(perPage) || perPage < 3 || perPage > 40) {
    return jsonResponse(
      { error: '페이지당 결과 수(per_page)는 3에서 40 사이의 정수여야 합니다.', code: 'INVALID_PER_PAGE' },
      400
    );
  }

  const cacheKey = `${q.toLowerCase()}|${imageType}|${page}|${perPage}`;
  const now = Date.now();
  const cached = memoryCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return jsonResponse(
      { ...cached.payload, cached: true },
      200,
      { 'Cache-Control': 'public, max-age=86400' }
    );
  }

  const upstreamUrl = new URL('https://pixabay.com/api/');
  upstreamUrl.searchParams.set('key', apiKey);
  upstreamUrl.searchParams.set('q', q);
  upstreamUrl.searchParams.set('image_type', imageType);
  upstreamUrl.searchParams.set('page', String(page));
  upstreamUrl.searchParams.set('per_page', String(perPage));
  upstreamUrl.searchParams.set('safesearch', 'true');

  try {
    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (upstreamRes.status === 429) {
      const retryAfter = upstreamRes.headers.get('X-RateLimit-Reset') ?? '60';
      return jsonResponse(
        {
          error: 'Pixabay API 요청 한도에 도달했습니다. 잠시 후 다시 시도해주세요.',
          code: 'RATE_LIMITED',
          retryAfterSeconds: Number.parseInt(retryAfter, 10) || 60,
        },
        429
      );
    }

    if (!upstreamRes.ok) {
      return jsonResponse(
        {
          error: `외부 검색 API 응답 오류가 발생했습니다. (HTTP ${upstreamRes.status})`,
          code: 'UPSTREAM_ERROR',
        },
        upstreamRes.status >= 400 && upstreamRes.status < 500 ? 400 : 502
      );
    }

    const data = await upstreamRes.json();
    const rawHits = Array.isArray(data?.hits) ? data.hits : [];

    // Return only the fields required by the FLoD Explore UI (never assume vectorURL exists)
    const hits = rawHits.map((hit: Record<string, unknown>) => ({
      id: hit.id,
      pageURL: typeof hit.pageURL === 'string' ? hit.pageURL : 'https://pixabay.com/',
      type: typeof hit.type === 'string' ? hit.type : imageType,
      categoryType: classifyMediaType(hit.type),
      tags: typeof hit.tags === 'string' ? hit.tags : '',
      previewURL: typeof hit.previewURL === 'string' ? hit.previewURL : '',
      webformatURL: typeof hit.webformatURL === 'string' ? hit.webformatURL : '',
      largeImageURL: typeof hit.largeImageURL === 'string' ? hit.largeImageURL : '',
      vectorURL: typeof hit.vectorURL === 'string' ? hit.vectorURL : null,
      imageWidth: typeof hit.imageWidth === 'number' ? hit.imageWidth : null,
      imageHeight: typeof hit.imageHeight === 'number' ? hit.imageHeight : null,
      user: typeof hit.user === 'string' ? hit.user : 'Pixabay Creator',
      userImageURL: typeof hit.userImageURL === 'string' ? hit.userImageURL : '',
      userURL:
        typeof hit.userURL === 'string'
          ? hit.userURL
          : typeof hit.user_id === 'number'
          ? `https://pixabay.com/users/${hit.user_id}/`
          : 'https://pixabay.com/',
      likes: typeof hit.likes === 'number' ? hit.likes : 0,
      downloads: typeof hit.downloads === 'number' ? hit.downloads : 0,
      views: typeof hit.views === 'number' ? hit.views : 0,
    }));

    const payload = {
      query: q,
      imageType,
      page,
      perPage,
      total: typeof data?.total === 'number' ? data.total : hits.length,
      totalHits: typeof data?.totalHits === 'number' ? data.totalHits : hits.length,
      source: 'Pixabay',
      hits,
    };

    if (memoryCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = memoryCache.keys().next().value;
      if (oldestKey) memoryCache.delete(oldestKey);
    }
    memoryCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, payload });

    return jsonResponse(
      { ...payload, cached: false },
      200,
      { 'Cache-Control': 'public, max-age=86400' }
    );
  } catch {
    return jsonResponse(
      {
        error: 'Pixabay API 서버와 통신하는 중 네트워크 오류가 발생했습니다.',
        code: 'NETWORK_ERROR',
      },
      502
    );
  }
});

