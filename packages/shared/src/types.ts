/** Current state of a process variable as sent over the wire. */
export interface VariableDto {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  updatedAt: string;
  updatedByStationId: number | null;
}

/** A single audit log entry. */
export interface VariableChangeDto {
  id: number;
  variableKey: string;
  oldValue: number;
  newValue: number;
  stationId: number;
  createdAt: string;
}

/** One page of the change history, newest first. */
export interface HistoryPage {
  items: VariableChangeDto[];
  /** Pass as `before` to get the next (older) page; null when there is nothing more. */
  nextCursor: number | null;
}

export interface StationDto {
  id: number;
  name: string | null;
  lastSeenAt: string;
}
