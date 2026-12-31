-- Word topics edited in /admin (FEAT-038 AC22). No foreign key from vocab_items: a seed file with a new key must not fail a deploy.
CREATE TABLE "topics" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    CONSTRAINT "topics_pkey" PRIMARY KEY ("key")
);
-- One row: the version of the whole list.
CREATE TABLE "topic_list" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "row_version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "topic_list_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "topic_list_one_row_check" CHECK ("id" = 1)
);
INSERT INTO "topic_list" ("id") VALUES (1);
INSERT INTO "topics" ("key", "name", "sort_order") VALUES
    ('family', 'Gia đình', 1),
    ('food', 'Đồ ăn', 2),
    ('home', 'Nhà cửa', 3),
    ('animals', 'Con vật', 4),
    ('colors', 'Màu sắc', 5),
    ('body', 'Cơ thể', 6),
    ('nature', 'Thiên nhiên', 7),
    ('school', 'Trường học', 8),
    ('daily', 'Hằng ngày', 9),
    ('feelings', 'Cảm xúc', 10),
    ('travel', 'Du lịch', 11),
    ('clothes', 'Quần áo', 12),
    ('jobs', 'Nghề nghiệp', 13),
    ('time', 'Thời gian', 14),
    ('actions', 'Hành động', 15);
-- Keys words already use that have no name yet.
INSERT INTO "topics" ("key", "name", "sort_order")
SELECT DISTINCT "topic_key", "topic_key", 1000 FROM "vocab_items" WHERE "topic_key" IS NOT NULL
ON CONFLICT ("key") DO NOTHING;
