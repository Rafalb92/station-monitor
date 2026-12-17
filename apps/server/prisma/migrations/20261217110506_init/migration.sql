-- CreateTable
CREATE TABLE "variables" (
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "min" DOUBLE PRECISION NOT NULL,
    "max" DOUBLE PRECISION NOT NULL,
    "step" DOUBLE PRECISION NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by_station_id" INTEGER,

    CONSTRAINT "variables_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "stations" (
    "id" INTEGER NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "variable_changes" (
    "id" SERIAL NOT NULL,
    "variable_key" TEXT NOT NULL,
    "old_value" DOUBLE PRECISION NOT NULL,
    "new_value" DOUBLE PRECISION NOT NULL,
    "station_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "variable_changes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "variable_changes_variable_key_created_at_idx" ON "variable_changes"("variable_key", "created_at");

-- CreateIndex
CREATE INDEX "variable_changes_station_id_created_at_idx" ON "variable_changes"("station_id", "created_at");

-- AddForeignKey
ALTER TABLE "variables" ADD CONSTRAINT "variables_updated_by_station_id_fkey" FOREIGN KEY ("updated_by_station_id") REFERENCES "stations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variable_changes" ADD CONSTRAINT "variable_changes_variable_key_fkey" FOREIGN KEY ("variable_key") REFERENCES "variables"("key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variable_changes" ADD CONSTRAINT "variable_changes_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
