import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from '@supabase/supabase-js';

import { GetHealthApiResponse } from '^/src/entities/health/types';
import { IS_PRODUCTION } from '^/src/shared/environment/constants';
import { createServerSideClient } from '^/src/shared/supabase/server';

export async function getHealth(): Promise<GetHealthApiResponse> {
  if (!IS_PRODUCTION) {
    return {
      status: 'open',
    };
  }

  try {
    const supabase = await createServerSideClient();
    const response = await supabase.functions.invoke(
      'yso-arcade-records-health'
    );

    if (
      response.error instanceof FunctionsHttpError ||
      response.error instanceof FunctionsRelayError ||
      response.error instanceof FunctionsFetchError
    ) {
      throw new Error('Error in invoking Supabase edge functions.');
    }

    return response.data;
  } catch {
    return {
      status: 'closed',
      maintenanceMessage:
        '사이트 로딩 중 일시적인 에러가 발생하였습니다. 이후에도 지속적으로 문제 발생 시 아래 카카오톡 오픈채팅방으로 연락 부탁드립니다.',
    };
  }
}
