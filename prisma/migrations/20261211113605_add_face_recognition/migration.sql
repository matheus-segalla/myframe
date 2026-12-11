-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "allow_face_search" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "photos" ADD COLUMN     "face_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "face_indexed_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "photo_faces" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "photo_id" UUID NOT NULL,
    "provider" VARCHAR(30) NOT NULL,
    "external_face_id" VARCHAR(120),
    "embedding" vector(1024),
    "confidence" DOUBLE PRECISION,
    "bounding_box" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photo_faces_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_photo_faces_event_photo" ON "photo_faces"("event_id", "photo_id");

-- AddForeignKey
ALTER TABLE "photo_faces" ADD CONSTRAINT "photo_faces_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_faces" ADD CONSTRAINT "photo_faces_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "photos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateIndex (HNSW cosine similarity for fast face search)
CREATE INDEX "idx_photo_faces_embedding_hnsw" ON "photo_faces" USING hnsw ("embedding" vector_cosine_ops);
