import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

import { EvaluationCriterion } from '^/src/entities/parse-evaluation/types';
import { parseEvaluation } from '^/src/entities/parse-evaluation/util';
import { ArcadeRecordPostDBInput } from '^/src/entities/types/post';
import { getCrossOriginBlockResponse } from '^/src/shared/cross-origin/util';
import { insertData } from '^/src/shared/supabase/database';
import { removeUnusedImages } from '^/src/shared/supabase/image';
import { createServerSideClient } from '^/src/shared/supabase/server';
import { generateKstDate } from '^/src/shared/util/generate-kst-date';
import { parseDateToDatabaseString } from '^/src/shared/util/parse-date';

export async function POST(request: Request) {
  const crossOriginBlockResponse = getCrossOriginBlockResponse(request);
  if (crossOriginBlockResponse) {
    return crossOriginBlockResponse;
  }

  const supabase = await createServerSideClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '로그인이 필요합니다.',
      },
      { status: 401 }
    );
  }

  const formData = await request.formData();

  const arcadeRecordId = formData.get('arcadeRecordId')?.toString();
  const title = formData.get('title')?.toString();
  const arcadeId = formData.get('arcadeId')?.toString();
  const methodId = formData.get('methodId')?.toString();
  const achievedAt = formData.get('achievedAt')?.toString();
  const score = formData.get('score')?.toString() ?? '';
  const elapsedTime = formData.get('elapsedTime')?.toString() ?? '';
  const stage = formData.get('stage')?.toString();
  const rank = formData.get('rank')?.toString();
  const comment = formData.get('comment')?.toString();
  const note = formData.get('note')?.toString();
  const youTubeId = formData.get('youTubeId')?.toString();
  const tags = formData.getAll('tags') as string[];

  const thumbnailUrl = formData.get('thumbnailUrl')?.toString();
  const originalImageUrls = formData.getAll('originalImageUrls') as string[];

  const isScoreVerified = (() => {
    try {
      const result = parseEvaluation(score);
      return result.evaluationCriterion === EvaluationCriterion.SCORE;
    } catch {
      return false;
    }
  })();
  const isElapsedTimeVerified = (() => {
    if (elapsedTime.length === 0) {
      return true;
    }
    try {
      const result = parseEvaluation(elapsedTime);
      return result.evaluationCriterion === EvaluationCriterion.TIME;
    } catch {
      return false;
    }
  })();
  const isEvaluationInputted = score.length > 0 || elapsedTime.length > 0;
  const isEvaluationVerified =
    isEvaluationInputted && isScoreVerified && isElapsedTimeVerified;

  if (!arcadeRecordId) {
    return NextResponse.json(
      {
        result: 'failed',
        error:
          '아케이드 기록 ID가 존재하지 않습니다. 새로고침하여 다시 시도해주십시오.',
      },
      { status: 400 }
    );
  }

  if (!title) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '제목을 입력해주세요.',
      },
      { status: 400 }
    );
  }

  if (!arcadeId) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '아케이드 부문을 선택해주세요.',
      },
      { status: 400 }
    );
  }

  if (!methodId) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '플레이 수단을 선택해주세요.',
      },
      { status: 400 }
    );
  }

  if (!achievedAt) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '달성 일자를 입력해주세요.',
      },
      { status: 400 }
    );
  }

  if (!isEvaluationVerified) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '점수나 시간을 올바르게 입력해주세요.',
      },
      { status: 400 }
    );
  }

  if (!stage) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '최종 스테이지를 입력해주세요.',
      },
      { status: 400 }
    );
  }

  if (!comment) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '코멘터리를 입력해주세요.',
      },
      { status: 400 }
    );
  }

  if (!thumbnailUrl) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '썸네일을 첨부해주세요.',
      },
      { status: 400 }
    );
  }

  if (originalImageUrls.length === 0) {
    return NextResponse.json(
      {
        result: 'failed',
        error: '원본 이미지를 첨부해주세요.',
      },
      { status: 400 }
    );
  }

  const createdAt = parseDateToDatabaseString(generateKstDate());

  try {
    await insertData<Omit<ArcadeRecordPostDBInput, 'id'>>({
      insertInto: 'records',
      value: {
        title: title,
        arcade_id: arcadeId,
        arcade_record_id: arcadeRecordId,
        method_id: methodId,
        evaluation: '',
        score,
        elapsed_time: elapsedTime,
        stage: stage,
        rank,
        comment: comment,
        tags,
        note,
        youtube_id: youTubeId,
        thumbnail_url: thumbnailUrl,
        image_urls: originalImageUrls,
        achieved_at: achievedAt,
        created_at: createdAt,
        modified_at: createdAt,
      },
    });

    console.log(
      `Created arcade-record post: ${arcadeRecordId} at ${createdAt}`
    );

    revalidatePath('/', 'page');
    revalidatePath('/records', 'layout');

    const imagePath = `records/${arcadeRecordId}`;
    const usedImages = originalImageUrls
      .concat([thumbnailUrl!])
      .map((image) => image.split('/').pop()!);
    removeUnusedImages(imagePath, usedImages);

    return NextResponse.json({ result: 'success' }, { status: 201 });
  } catch (error) {
    console.error(
      `Error in creating arcade-record post: ${arcadeRecordId} at ${createdAt} (${error})`
    );

    return NextResponse.json(
      {
        result: 'failed',
        error: '서버에서 에러가 발생했습니다. 잠시 후 다시 시도해주세요.',
      },
      { status: 502 }
    );
  }
}
