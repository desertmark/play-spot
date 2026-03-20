import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1774004055637 implements MigrationInterface {
    name = 'Init1774004055637'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "establishments" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "owner_id" uuid NOT NULL,
                "name" text NOT NULL,
                "description" text,
                "address" text NOT NULL,
                "city" text NOT NULL,
                "country" text NOT NULL,
                "state" text NOT NULL,
                "zip_code" text NOT NULL,
                "longitude" double precision NOT NULL,
                "latitude" double precision NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_7fb6da6c365114ccb61b091bbdf" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."bookable_units_sport_type_enum" AS ENUM(
                'padel',
                'football',
                'tennis',
                'basketball',
                'other'
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "bookable_units" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "establishment_id" uuid NOT NULL,
                "name" text NOT NULL,
                "sport_type" "public"."bookable_units_sport_type_enum" NOT NULL,
                "description" text,
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_64fdee9d3ea24fdab4d2b9ddee4" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."reservations_status_enum" AS ENUM('confirmed', 'cancelled')
        `);
        await queryRunner.query(`
            CREATE TABLE "reservations" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "user_id" uuid NOT NULL,
                "status" "public"."reservations_status_enum" NOT NULL DEFAULT 'confirmed',
                "notes" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_da95cef71b617ac35dc5bcda243" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "reservation_slots" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "reservation_id" uuid NOT NULL,
                "time_slot_id" uuid NOT NULL,
                "date" date NOT NULL,
                CONSTRAINT "PK_4c418be6a668b435c3f14d8f6ba" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_unique_active_booking" ON "reservation_slots" ("time_slot_id", "date")
        `);
        await queryRunner.query(`
            CREATE TABLE "time_slots" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "bookable_unit_id" uuid NOT NULL,
                "day_of_week" smallint NOT NULL,
                "start_time" TIME NOT NULL,
                "end_time" TIME NOT NULL,
                "is_active" boolean NOT NULL DEFAULT true,
                CONSTRAINT "PK_f87c73d8648c3f3f297adba3cb8" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "bookable_units"
            ADD CONSTRAINT "FK_f49339d106ddbeb8c18a87d0305" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "reservation_slots"
            ADD CONSTRAINT "FK_d6f29b90b27f4e4433348699932" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "reservation_slots"
            ADD CONSTRAINT "FK_22c193d35f678209ccce488ba4f" FOREIGN KEY ("time_slot_id") REFERENCES "time_slots"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "time_slots"
            ADD CONSTRAINT "FK_1983afa965babde903dcaa089e5" FOREIGN KEY ("bookable_unit_id") REFERENCES "bookable_units"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "time_slots" DROP CONSTRAINT "FK_1983afa965babde903dcaa089e5"
        `);
        await queryRunner.query(`
            ALTER TABLE "reservation_slots" DROP CONSTRAINT "FK_22c193d35f678209ccce488ba4f"
        `);
        await queryRunner.query(`
            ALTER TABLE "reservation_slots" DROP CONSTRAINT "FK_d6f29b90b27f4e4433348699932"
        `);
        await queryRunner.query(`
            ALTER TABLE "bookable_units" DROP CONSTRAINT "FK_f49339d106ddbeb8c18a87d0305"
        `);
        await queryRunner.query(`
            DROP TABLE "time_slots"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_unique_active_booking"
        `);
        await queryRunner.query(`
            DROP TABLE "reservation_slots"
        `);
        await queryRunner.query(`
            DROP TABLE "reservations"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."reservations_status_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "bookable_units"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."bookable_units_sport_type_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "establishments"
        `);
    }

}
