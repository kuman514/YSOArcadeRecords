import { NextResponse } from 'next/server';

function checkIsCrossOriginRequest(request: Request): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite) {
    switch (secFetchSite) {
      case 'same-origin':
      case 'same-site':
      case 'none':
        return false;
      default:
        // 'cross-site' 등 그 외 값은 교차 출처로 간주한다.
        return true;
    }
  }

  const origin = request.headers.get('origin');
  if (!origin) {
    // Sec-Fetch-Site도 Origin도 없으면 출처를 검증할 수 없으므로 차단한다.
    return true;
  }

  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!host) {
    return true;
  }

  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

/**
 * CSRF 방어 가드.
 *
 * Server Action과 달리 커스텀 route handler에는 프레임워크가 제공하는 CSRF
 * 보호가 없다. 쿠키 세션만으로 인증하는 상태 변경 핸들러(POST/PUT 등)는 교차
 * 출처 요청을 명시적으로 거부해야, 공격자 페이지가 로그인된 사용자의 세션
 * 쿠키를 실어 상태를 변경하는 것을 막을 수 있다.
 *
 * 브라우저가 보내는 `Sec-Fetch-Site`를 우선 신뢰하고(최신 브라우저 전부 지원),
 * 없으면 `Origin`과 `Host`를 비교하는 폴백을 사용한다. 동일 출처의 fetch/XHR
 * POST/PUT 요청은 항상 둘 중 하나 이상을 포함하므로, 둘 다 없는 경우는 안전하게
 * 차단한다.
 *
 * 차단해야 하면 403 응답을, 통과면 `null`을 반환한다.
 */
export function getCrossOriginBlockResponse(
  request: Request
): NextResponse | null {
  if (!checkIsCrossOriginRequest(request)) {
    return null;
  }

  return NextResponse.json(
    {
      result: 'failed',
      error: '잘못된 요청 출처입니다.',
    },
    { status: 403 }
  );
}
