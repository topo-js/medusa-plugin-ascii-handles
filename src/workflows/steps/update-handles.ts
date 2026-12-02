import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { renameHandle, type HandleEntity } from "../../utils/handles";
import type { HandleRename } from "./get-handle-renames";

export type UpdateHandlesStepInput = {
  entity: HandleEntity;
  renames: HandleRename[];
};

export const updateHandlesStepId = "update-handles";

/**
 * Renames each record through Medusa's own update workflow (updateProductsWorkflow,
 * updateProductCategoriesWorkflow, updateCollectionsWorkflow), so `*.updated`
 * subscribers see the change. Compensation puts the old handles back.
 */
export const updateHandlesStep = createStep(
  updateHandlesStepId,
  async ({ entity, renames }: UpdateHandlesStepInput, { container }) => {
    const done: HandleRename[] = [];
    for (const rename of renames) {
      await renameHandle(container, entity, rename.id, rename.to);
      done.push(rename);
    }

    return new StepResponse(renames, { entity, renames: done });
  },
  async (data, { container }) => {
    if (!data) {
      return;
    }

    for (const { id, from } of [...data.renames].reverse()) {
      await renameHandle(container, data.entity, id, from);
    }
  },
);
