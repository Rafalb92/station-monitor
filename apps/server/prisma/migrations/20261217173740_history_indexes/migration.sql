-- DropIndex
DROP INDEX "variable_changes_station_id_created_at_idx";

-- DropIndex
DROP INDEX "variable_changes_variable_key_created_at_idx";

-- CreateIndex
CREATE INDEX "variable_changes_variable_key_id_idx" ON "variable_changes"("variable_key", "id");

-- CreateIndex
CREATE INDEX "variable_changes_station_id_id_idx" ON "variable_changes"("station_id", "id");
