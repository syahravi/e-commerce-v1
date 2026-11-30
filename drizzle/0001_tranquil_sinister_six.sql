DROP INDEX `variants_product_name_uq`;--> statement-breakpoint
CREATE UNIQUE INDEX `variants_product_name_uq` ON `variants` (`product_id`,`name`) WHERE "variants"."deleted_at" is null;