ALTER TABLE "peca" ADD COLUMN "grupo" text;--> statement-breakpoint
ALTER TABLE "troca" ADD COLUMN "odometro_estimado" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE "peca" SET "grupo" = 'Motor' WHERE lower("nome") IN ('óleo e filtro', 'correia dentada') AND "grupo" IS NULL;--> statement-breakpoint
UPDATE "peca" SET "grupo" = 'Freios' WHERE lower("nome") = 'pastilhas de freio' AND "grupo" IS NULL;--> statement-breakpoint
UPDATE "peca" SET "grupo" = 'Pneus e rodas' WHERE lower("nome") = 'pneus' AND "grupo" IS NULL;--> statement-breakpoint
UPDATE "peca" SET "grupo" = 'Elétrica' WHERE lower("nome") = 'bateria' AND "grupo" IS NULL;
