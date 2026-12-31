-- Card lessons go draft -> in review -> published, like lessons (FEAT-038 R8).
ALTER TABLE "course_lessons" ADD COLUMN "review_status" TEXT;
ALTER TABLE "course_lessons" ADD CONSTRAINT "course_lessons_review_status_check" CHECK ("review_status" = 'in_review');
