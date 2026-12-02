import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import type { HandleEntity } from "../../utils/handles";
import { asciiHandle, slugify } from "../../utils/slugify";

export type GetHandleRenamesStepInput = {
  entity: HandleEntity;
  /** Records to check; every record of the entity when left out. */
  ids?: string[];
};

export type HandleRename = { id: string; from: string; to: string };

type Row = { id: string; handle: string | null };

export const getHandleRenamesStepId = "get-handle-renames";

/**
 * Finds the records whose handle isn't plain a-z, 0-9 and hyphens, and the
 * free ASCII handle each one should get.
 */
export const getHandleRenamesStep = createStep(
  getHandleRenamesStepId,
  async ({ entity, ids }: GetHandleRenamesStepInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const list = async (filters?: { id: string[] }) =>
      (await query.graph({ entity, fields: ["id", "handle"], filters }))
        .data as Row[];

    if (ids && !ids.length) {
      return new StepResponse([] as HandleRename[]);
    }

    const targets = (await list(ids && { id: ids })).filter(
      (r): r is { id: string; handle: string } =>
        !!r.handle && slugify(r.handle) !== r.handle,
    );

    if (!targets.length) {
      return new StepResponse([] as HandleRename[]);
    }

    // Loads every handle to avoid collisions; fine for tens of thousands of records.
    const taken = new Set(
      (await list()).flatMap((r) => (r.handle ? [r.handle] : [])),
    );

    const renames: HandleRename[] = [];
    for (const record of targets) {
      const to = asciiHandle(record.handle, taken);
      if (to) {
        taken.add(to);
        renames.push({ id: record.id, from: record.handle, to });
      }
    }

    return new StepResponse(renames);
  },
);
