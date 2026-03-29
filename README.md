# 좋은습관PT 업무 대시보드 (Netlify 배포용)

원본 JSX 앱을 Netlify에서 바로 배포할 수 있도록 Vite + Netlify Functions 구조로 변환한 프로젝트입니다.

## 바뀐 점

- `window.storage` → 브라우저 `localStorage`로 변경
- Anthropic 브라우저 직접 호출 → Netlify Function(`/.netlify/functions/anthropic`)으로 변경
- 한국 시간 기준 날짜가 어긋날 수 있던 부분 보정
- Netlify용 `netlify.toml` 추가

## 폴더 구조

- `src/App.jsx`: 메인 앱
- `src/main.jsx`: React 진입점
- `netlify/functions/anthropic.js`: Anthropic API 프록시 함수
- `netlify.toml`: Netlify 설정

## 로컬 실행

```bash
npm install
npm run dev
```

## Netlify 배포

1. 이 폴더를 GitHub 등에 올린 뒤 Netlify에 연결합니다.
2. Netlify 사이트 설정에서 환경변수를 추가합니다.
   - `ANTHROPIC_API_KEY` = Anthropic API 키
   - `ANTHROPIC_MODEL` = 선택사항 (기본값: `claude-sonnet-4-6`)
3. Build command는 `npm run build`, Publish directory는 `dist`로 둡니다.
4. 배포합니다.

## 참고

- Anthropic API 키는 절대 프런트 코드에 직접 넣지 마세요.
- 과제 데이터는 사용자 브라우저의 `localStorage`에 저장됩니다.
