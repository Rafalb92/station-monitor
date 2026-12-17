import type { HistoryPage, HistoryQuery } from "@station-monitor/shared";
import { toVariableChangeDto } from "../variables/variables.mapper.js";
import { historyRepository } from "./history.repository.js";

export async function getHistoryPage(
  query: HistoryQuery,
): Promise<HistoryPage> {
  const rows = await historyRepository.findPage(query);
  const hasMore = rows.length > query.limit;
  const items = rows.slice(0, query.limit).map(toVariableChangeDto);
  const lastItem = items.at(-1);

  return {
    items,
    nextCursor: hasMore && lastItem ? lastItem.id : null,
  };
}
