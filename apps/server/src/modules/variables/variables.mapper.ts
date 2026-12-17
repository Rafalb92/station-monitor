import type { VariableChangeDto, VariableDto } from "@station-monitor/shared";
import type {
  Variable,
  VariableChange,
} from "../../generated/prisma/client.js";

export function toVariableDto(variable: Variable): VariableDto {
  return {
    key: variable.key,
    label: variable.label,
    unit: variable.unit,
    min: variable.min,
    max: variable.max,
    step: variable.step,
    value: variable.value,
    updatedAt: variable.updatedAt.toISOString(),
    updatedByStationId: variable.updatedByStationId,
  };
}

export function toVariableChangeDto(change: VariableChange): VariableChangeDto {
  return {
    id: change.id,
    variableKey: change.variableKey,
    oldValue: change.oldValue,
    newValue: change.newValue,
    stationId: change.stationId,
    createdAt: change.createdAt.toISOString(),
  };
}
