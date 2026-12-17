import {
  roundToStepPrecision,
  type VariableChangedEvent,
  type VariableDto,
  type VariableUpdateInput,
} from "@station-monitor/shared";
import { NotFoundError, ValidationError } from "../../common/errors.js";
import { prisma } from "../../db/prisma.js";
import { stationsRepository } from "../stations/stations.repository.js";
import { toVariableChangeDto, toVariableDto } from "./variables.mapper.js";
import { variablesRepository } from "./variables.repository.js";

export async function listVariables(): Promise<VariableDto[]> {
  const variables = await variablesRepository.findAll();
  return variables.map(toVariableDto);
}

/**
 * Applies a change requested by a station.
 * The new value and its audit entry are saved atomically.
 * Returns null when the value did not change.
 */
export async function applyVariableChange(
  stationId: number,
  input: VariableUpdateInput,
): Promise<VariableChangedEvent | null> {
  return prisma.$transaction(async (tx) => {
    const current = await variablesRepository.lockByKey(tx, input.key);

    if (!current) {
      throw new NotFoundError(`Variable "${input.key}" does not exist`);
    }

    const newValue = roundToStepPrecision(input.value, current.step);

    if (newValue < current.min || newValue > current.max) {
      throw new ValidationError(
        `Value must be between ${current.min} and ${current.max} ${current.unit}`,
      );
    }

    if (newValue === current.value) {
      return null;
    }

    await stationsRepository.touch(tx, stationId);

    const variable = await variablesRepository.updateValue(
      tx,
      input.key,
      newValue,
      stationId,
    );
    const change = await variablesRepository.createChange(tx, {
      variableKey: input.key,
      oldValue: current.value,
      newValue,
      stationId,
    });

    return {
      variable: toVariableDto(variable),
      change: toVariableChangeDto(change),
    };
  });
}
