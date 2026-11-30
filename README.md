# FLoD (Flow + Design) Web Prototype

크리에이터와 디자이너를 위한 올인원 디자인 워크스페이스 프로토타입 프로젝트입니다.

## 1. 기술 스택

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules)
- **Build Tool:** Vite
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Storage, Edge Functions, RLS)
- **External Search API:** Pixabay API (`pixabay-search` Edge Function 중계)
- **Hosting:** GitHub Pages (Hash 기반 라우팅 적용)

## 2. 로컬 실행 및 빌드

```bash
# 패키지 설치
npm install

# 환경 변수 파일 생성 (.env.example 참고)
cp .env.example .env.local

# 개발 서버 실행
npm run dev

# 프로덕션 빌드 및 미리보기
npm run build
npm run preview
```

## 3. 브랜드 로고 원본 파일 적용 안내

1. 제공받은 FLoD 심볼·워드마크 원본 이미지(예: `flod-logo.svg` 또는 `flod-logo.png`)를 `public/assets/logo/` 폴더에 넣습니다.
2. `src/utils/constants.js`의 `BRAND_LOGO_FILENAME` 값을 해당 파일명으로 지정하면 공통 헤더와 푸터에 즉시 원본 비율 그대로 적용됩니다.

## 4. Supabase 설정 순서

1. **데이터베이스 스키마 및 RLS 적용**
   - Supabase Dashboard > **SQL Editor**에서 `supabase/schema.sql` 전체를 실행합니다.
   - `profiles`, `posts`, `likes`, `comments` 테이블과 `avatars`, `designs` Storage 버킷 및 모든 RLS 정책이 자동 구성됩니다.
2. **Pixabay 검색 중계 Edge Function 배포**
   ```bash
   npx supabase secrets set PIXABAY_API_KEY=<발급받은_Pixabay_API_Key>
   npx supabase functions deploy pixabay-search
   ```
3. **Auth URL 등록**
   - Supabase Dashboard > **Authentication > URL Configuration**에서:
     - `Site URL`: 배포된 GitHub Pages 주소 (예: `https://<username>.github.io/<repo-name>/`)
     - `Redirect URLs`: `http://localhost:5173/**`, `https://<username>.github.io/<repo-name>/**`

## 5. GitHub Pages 배포

1. GitHub 저장소 **Settings > Secrets and variables > Actions**에 아래 Repository Secrets를 추가합니다.
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
2. **Settings > Pages > Source**를 `GitHub Actions`로 설정합니다.
3. `main` 브랜치에 푸시하면 `.github/workflows/deploy.yml`이 저장소 이름에 맞는 `base` 경로를 자동 계산해 빌드 후 배포합니다.

