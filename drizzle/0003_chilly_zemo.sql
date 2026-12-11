CREATE TABLE "peca" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"ativa" boolean DEFAULT true NOT NULL,
	"vida_util_km" integer,
	"vida_util_meses" integer
);
--> statement-breakpoint
CREATE TABLE "troca" (
	"id" serial PRIMARY KEY NOT NULL,
	"veiculo_id" integer NOT NULL,
	"peca_id" integer NOT NULL,
	"data" date NOT NULL,
	"odometro" integer NOT NULL,
	"observacao" text,
	"valor" numeric(10, 2),
	"despesa_id" integer
);
--> statement-breakpoint
ALTER TABLE "troca" ADD CONSTRAINT "troca_veiculo_id_veiculo_id_fk" FOREIGN KEY ("veiculo_id") REFERENCES "public"."veiculo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "troca" ADD CONSTRAINT "troca_peca_id_peca_id_fk" FOREIGN KEY ("peca_id") REFERENCES "public"."peca"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "troca" ADD CONSTRAINT "troca_despesa_id_despesa_id_fk" FOREIGN KEY ("despesa_id") REFERENCES "public"."despesa"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "peca_nome_lower_unique" ON "peca" USING btree (lower("nome"));