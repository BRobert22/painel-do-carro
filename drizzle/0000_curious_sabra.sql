CREATE TYPE "public"."tipo_combustivel" AS ENUM('gasolina_comum', 'gasolina_aditivada', 'etanol');--> statement-breakpoint
CREATE TABLE "abastecimento" (
	"id" serial PRIMARY KEY NOT NULL,
	"veiculo_id" integer NOT NULL,
	"data" date NOT NULL,
	"odometro" integer NOT NULL,
	"litros" numeric(7, 3) NOT NULL,
	"valor_pago" numeric(10, 2) NOT NULL,
	"tipo" "tipo_combustivel" NOT NULL,
	"tanque_cheio" boolean NOT NULL,
	"preco_tabela" numeric(6, 3)
);
--> statement-breakpoint
CREATE TABLE "categoria" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"ativa" boolean DEFAULT true NOT NULL,
	CONSTRAINT "categoria_nome_unique" UNIQUE("nome")
);
--> statement-breakpoint
CREATE TABLE "despesa" (
	"id" serial PRIMARY KEY NOT NULL,
	"veiculo_id" integer NOT NULL,
	"data" date NOT NULL,
	"odometro" integer,
	"categoria_id" integer NOT NULL,
	"descricao" text NOT NULL,
	"valor" numeric(10, 2) NOT NULL,
	"fornecedor" text
);
--> statement-breakpoint
CREATE TABLE "veiculo" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"placa" text,
	"ano" integer,
	"odometro_inicial" integer,
	"capacidade_tanque_l" numeric(5, 1)
);
--> statement-breakpoint
CREATE TABLE "vencimento" (
	"id" serial PRIMARY KEY NOT NULL,
	"veiculo_id" integer NOT NULL,
	"descricao" text NOT NULL,
	"categoria_id" integer NOT NULL,
	"data_alvo" date,
	"odometro_alvo" integer,
	"recorrente" boolean NOT NULL,
	"intervalo_meses" integer,
	"intervalo_km" integer,
	"valor_estimado" numeric(10, 2),
	"pago" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "abastecimento" ADD CONSTRAINT "abastecimento_veiculo_id_veiculo_id_fk" FOREIGN KEY ("veiculo_id") REFERENCES "public"."veiculo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "despesa" ADD CONSTRAINT "despesa_veiculo_id_veiculo_id_fk" FOREIGN KEY ("veiculo_id") REFERENCES "public"."veiculo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "despesa" ADD CONSTRAINT "despesa_categoria_id_categoria_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categoria"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vencimento" ADD CONSTRAINT "vencimento_veiculo_id_veiculo_id_fk" FOREIGN KEY ("veiculo_id") REFERENCES "public"."veiculo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vencimento" ADD CONSTRAINT "vencimento_categoria_id_categoria_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categoria"("id") ON DELETE no action ON UPDATE no action;