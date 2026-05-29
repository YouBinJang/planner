# Multi-Agent Code Review System

## Overview

PR이 열리거나 업데이트되면 오케스트레이터가 세 개의 전문 에이전트를 병렬로 실행해 코드를 리뷰하고 GitHub PR에 결과를 코멘트로 작성한다.

## Workflow

### 1. Trigger

- GitHub Actions(`claude-review.yml`)가 `pull_request` 이벤트를 감지하면 Claude Code CLI를 호출한다.
- 오케스트레이터는 `gh pr diff {PR_NUMBER}`로 전체 diff를 수신한다.

### 2. Parallel Agent Execution

오케스트레이터는 아래 세 에이전트를 `isolation: worktree` 모드로 동시에 스폰한다. 각 에이전트는 독립된 Git Worktree에서 실행되므로 서로의 파일시스템 상태에 영향을 주지 않는다.

| Agent | Definition | Focus |
|-------|-----------|-------|
| Security Reviewer | `.claude/agents/security-reviewer.md` | OWASP Top 10, 인증/인가, 민감 데이터 노출 |
| Performance Reviewer | `.claude/agents/performance-reviewer.md` | 알고리즘 복잡도, N+1 쿼리, 메모리 누수 |
| Style Reviewer | `.claude/agents/style-reviewer.md` | 코딩 컨벤션, 가독성, 네이밍 |

### 3. Result File Storage

각 에이전트는 분석 완료 후 결과를 아래 경로에 마크다운 파일로 저장한다.

| Agent | 저장 경로 |
|-------|----------|
| Security Reviewer | `/tmp/review/security.md` |
| Performance Reviewer | `/tmp/review/performance.md` |
| Style Reviewer | `/tmp/review/style.md` |

오케스트레이터는 세 파일을 읽어 최종 리뷰를 `/tmp/review/final.md`에 작성한다.

```
/tmp/review/
├── security.md       ← security-reviewer 결과
├── performance.md    ← performance-reviewer 결과
├── style.md          ← style-reviewer 결과
└── final.md          ← 오케스트레이터 취합 결과 (GitHub PR 코멘트 원본)
```

> `/tmp/review/` 디렉토리는 오케스트레이터가 에이전트 스폰 전에 생성한다.
> 각 파일은 에이전트 실행 시마다 덮어쓴다(overwrite).

### 4. Result Aggregation

오케스트레이터는 `/tmp/review/security.md`, `/tmp/review/performance.md`, `/tmp/review/style.md`를 순서대로 읽은 뒤 아래 세 단계로 취합하여 `/tmp/review/final.md`를 작성한다.

#### 4-1. 중복 이슈 제거

동일한 파일과 라인 번호를 지적하는 이슈가 여러 에이전트에서 발견된 경우, **심각도가 가장 높은 항목 하나만 유지**하고 나머지는 제거한다.

```
예) security.md   → [높음] auth.js:42 - 입력 검증 미흡
    style.md      → [낮음] auth.js:42 - 명명 규칙 위반
    결과           → [높음] auth.js:42 - 입력 검증 미흡  ← 유지
                    [낮음] auth.js:42 - 명명 규칙 위반  ← 제거
```

동일 파일이지만 **라인 번호가 다른** 이슈는 별개 항목으로 모두 유지한다.

#### 4-2. 우선순위 매트릭스 생성

중복 제거 후 남은 이슈 각각에 **수정 난이도**와 **영향도**를 부여하고 2×3 매트릭스로 분류한다.

**수정 난이도 기준**

| 난이도 | 기준 |
|--------|------|
| 쉬움 | 한 줄~수 줄 수정, 로직 변경 없음 (예: 상수 추출, 변수명 변경) |
| 중간 | 함수 분리, 쿼리 구조 변경, 캐싱 레이어 추가 등 부분 리팩터링 |
| 어려움 | 아키텍처 변경, 인증 체계 재설계, 다수 파일에 걸친 수정 |

**영향도 기준**

| 영향도 | 기준 |
|--------|------|
| 높음 | 보안 취약점·데이터 손실·서비스 장애로 이어질 수 있는 이슈 |
| 중간 | 성능 저하·코드 유지보수 비용 증가·잠재적 버그 위험 |
| 낮음 | 가독성·스타일·컨벤션 불일치 등 기능에 영향 없는 이슈 |

**우선순위 매트릭스**

|  | 영향도: 높음 | 영향도: 중간 | 영향도: 낮음 |
|--|:-----------:|:-----------:|:-----------:|
| **수정: 쉬움** | 🔴 즉시 수정 | 🟠 이번 PR | 🟡 다음 PR |
| **수정: 중간** | 🔴 즉시 수정 | 🟠 이번 PR | 🟢 백로그 |
| **수정: 어려움** | 🟠 이번 PR | 🟡 다음 PR | 🟢 백로그 |

#### 4-3. 높은 심각도 요약 섹션

`final.md` 최상단에 **심각도 높음** 이슈만 추출하여 별도 요약 섹션을 작성한다.

```markdown
## ⚠️ 즉시 조치 필요 항목

| 우선순위 | 파일:라인 | 이슈 | 난이도 | 영향도 |
|---------|----------|------|--------|--------|
| 🔴 즉시 수정 | auth.js:42 | SQL Injection | 쉬움 | 높음 |
| 🔴 즉시 수정 | api.js:87 | 시크릿 하드코딩 | 쉬움 | 높음 |
| 🟠 이번 PR   | db.js:130 | N+1 쿼리 | 어려움 | 높음 |

높음 심각도 N건 — 머지 전 전체 해결 권고
```

높은 심각도 이슈가 없으면 해당 섹션을 `✅ 즉시 조치 필요 항목 없음`으로 대체한다.

요약 섹션 이후에 전체 이슈 목록(중간·낮음 포함)을 심각도 순(`높음 → 중간 → 낮음`)으로 나열한다.

### 5. GitHub PR Comment

심각도에 따라 PR 리뷰 액션을 결정한다. `/tmp/review/final.md` 내용을 본문으로 사용한다.

```
critical 존재  →  gh pr review --request-changes --body-file /tmp/review/final.md
low only      →  gh pr review --approve        --body-file /tmp/review/final.md
그 외          →  gh pr review --comment        --body-file /tmp/review/final.md
```

이후 `gh api POST /repos/{owner}/{repo}/pulls/{n}/comments`로 파일·라인 지정 인라인 코멘트를 작성한다.

## Agent Definitions

각 에이전트의 역할과 지시는 아래 파일에 정의한다.

- `.claude/agents/security-reviewer.md`
- `.claude/agents/performance-reviewer.md`
- `.claude/agents/style-reviewer.md`

## Directory Structure

```
my-project/
├── .claude/
│   ├── settings.json          # Claude Code 권한 및 환경 설정
│   └── agents/
│       ├── security-reviewer.md
│       ├── performance-reviewer.md
│       └── style-reviewer.md
├── .github/
│   └── workflows/
│       └── claude-review.yml  # PR 트리거 → Claude Code CLI 호출
└── CLAUDE.md                  # 이 파일
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Claude API 인증 키 (GitHub Secret으로 관리) |
| `GITHUB_TOKEN` | PR 코멘트 작성 권한 (Actions 기본 제공) |

## Notes

- 워크트리는 리뷰 완료 후 `git worktree remove --force`로 자동 정리된다. 변경사항이 없으면 자동 삭제된다.
- 리뷰 결과는 PR 코멘트로만 반영하며 코드를 직접 수정하지 않는다.
- `/tmp/review/` 파일은 PR 코멘트 작성 완료 후 삭제하지 않는다. 디버깅 및 재실행 시 이전 결과 비교에 활용할 수 있다.
