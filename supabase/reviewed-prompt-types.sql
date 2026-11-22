-- Curator review, 2026-11-22. Apply in the intended environment only.
-- ID + original title + body marker + old type: no broad title-based classification.
BEGIN;
UPDATE public.prompts SET prompt_type='functional'
WHERE id=1116 AND title='创建"高级设计感"文字卡片报告' AND prompt LIKE '%AI网页生成提示词%' AND prompt_type='image';
UPDATE public.prompts SET prompt_type='image', mode='edit'
WHERE id=1115 AND title='修复老照片' AND prompt LIKE '%portrait_restoration%' AND prompt_type='functional';
COMMIT;
