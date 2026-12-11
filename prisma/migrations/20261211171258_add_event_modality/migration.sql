-- DropIndex
DROP INDEX "idx_photo_faces_embedding_hnsw";

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "modality" VARCHAR(60) NOT NULL DEFAULT 'Corrida';
