/**
 * FLoD Font Introduction & Coming Soon Page (Section 4.11)
 * Route: #/font (also supports /font redirect)
 * Strictly UI-only coming soon notice — no fake font file downloads or generator tools.
 */

export function renderFontPage(container) {
  container.innerHTML = `
    <div class="container" style="padding-top:48px;">
      <section class="card" style="max-width:860px; margin:0 auto; overflow:hidden;">
        <div style="padding:48px 36px; background:radial-gradient(circle at 85% 15%, rgba(79, 226, 215, 0.22), transparent 50%), radial-gradient(circle at 15% 85%, rgba(133, 185, 250, 0.24), transparent 50%), var(--bg-primary); border-bottom:1px solid var(--border-subtle);">
          <span class="badge badge--mint" style="margin-bottom:14px;">현재 준비 중 · Coming Soon</span>
          <h1 style="font-size:clamp(1.9rem, 3.6vw, 2.75rem); margin-bottom:14px;">
            FLoD 전용 브랜드 서체 프로젝트
          </h1>
          <p style="font-size:1.05rem; color:var(--text-secondary); max-width:640px; margin-bottom:0;">
            디자이너의 아이디어 흐름을 방해하지 않는 높은 가독성과 부드러운 곡선 조형을 결합한
            <strong>FLoD 전용 폰트</strong>는 현재 기획 및 제작 준비 중입니다.
          </p>
        </div>

        <div class="card__body" style="padding:32px 36px;">
          <div class="grid-3" style="margin-bottom:28px;">
            <div style="padding:18px; border-radius:var(--radius-md); background:var(--bg-cool); border:1px solid var(--border-subtle);">
              <strong style="display:block; margin-bottom:6px;">01 · Flow Geometry</strong>
              <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">
                FLoD 심볼의 유연한 연결감과 라운드 터미널에서 착안한 조형 방향성
              </p>
            </div>
            <div style="padding:18px; border-radius:var(--radius-md); background:var(--bg-cool); border:1px solid var(--border-subtle);">
              <strong style="display:block; margin-bottom:6px;">02 · Bilingual Clarity</strong>
              <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">
                영문 디스플레이와 한글 본문 환경이 자연스럽게 어우러지는 시각 비례 연구
              </p>
            </div>
            <div style="padding:18px; border-radius:var(--radius-md); background:var(--bg-cool); border:1px solid var(--border-subtle);">
              <strong style="display:block; margin-bottom:6px;">03 · Open Workspace</strong>
              <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">
                향후 정식 개발 완료 시 크리에이터 워크스페이스에서 활용할 수 있도록 공개 예정
              </p>
            </div>
          </div>

          <div class="status-box status-box--notice" style="margin-bottom:28px;">
            <strong>상태 안내:</strong>
            현재 프로토타입에서는 FLoD 전용 폰트의 브랜드 방향성만 소개하며, 실제 폰트 파일 다운로드나 웹폰트 배포는 아직 제공되지 않습니다.
          </div>

          <div style="display:flex; gap:12px; flex-wrap:wrap;">
            <a href="#/" class="btn btn--primary">Home으로 돌아가기</a>
            <a href="#/explore" class="btn btn--secondary">Explore 자료 탐색하기</a>
            <a href="#/ai-studio" class="btn btn--ghost">AI Studio 열기</a>
          </div>
        </div>
      </section>
    </div>
  `;
}

