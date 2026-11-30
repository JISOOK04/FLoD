/**
 * FLoD Application Constants
 * Section 3.1: Do not invent arbitrary logo paths if original logo file is not yet placed in public/assets/logo/.
 * Once the user places their original logo file in public/assets/logo/ (e.g. "flod-logo.svg"),
 * set BRAND_LOGO_FILENAME below to that exact filename.
 */
export const BRAND_LOGO_FILENAME = '';

export function getBrandLogoUrl() {
  if (!BRAND_LOGO_FILENAME) return '';
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}assets/logo/${BRAND_LOGO_FILENAME}`;
}

export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB (matches Supabase Storage bucket policy)

export const STORAGE_BUCKETS = {
  AVATARS: 'avatars',
  DESIGNS: 'designs',
};

export const PIXABAY_TYPES = [
  { value: 'all', label: '전체' },
  { value: 'photo', label: '사진' },
  { value: 'illustration', label: '일러스트' },
  { value: 'vector', label: '벡터' },
];

