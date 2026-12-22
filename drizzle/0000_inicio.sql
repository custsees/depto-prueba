CREATE TABLE `facturas` (
	`owner_id` text NOT NULL,
	`factura_id` text NOT NULL,
	`cliente` text NOT NULL,
	`total_centavos` integer NOT NULL,
	`vence` text NOT NULL,
	PRIMARY KEY(`owner_id`, `factura_id`),
	CONSTRAINT "factura_total_valido" CHECK("facturas"."total_centavos" > 0)
);
--> statement-breakpoint
CREATE TABLE `borradores` (
	`owner_id` text NOT NULL,
	`factura_id` text NOT NULL,
	`texto` text NOT NULL,
	`estado` text DEFAULT 'pendiente' NOT NULL,
	`creado` text NOT NULL,
	PRIMARY KEY(`owner_id`, `factura_id`),
	FOREIGN KEY (`owner_id`,`factura_id`) REFERENCES `facturas`(`owner_id`,`factura_id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "borrador_estado_valido" CHECK("borradores"."estado" in ('pendiente', 'aprobado'))
);
