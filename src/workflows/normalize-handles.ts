import {
  createHook,
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { HandleEntity } from "../utils/handles";
import { getHandleRenamesStep } from "./steps/get-handle-renames";
import { updateHandlesStep } from "./steps/update-handles";

export type NormalizeHandlesWorkflowInput = {
  /** `product`, `product_category` or `product_collection`. */
  entity: HandleEntity;
  /** Records to normalize; every record of the entity when left out. */
  ids?: string[];
};

export const normalizeHandlesWorkflowId = "normalize-handles";

/**
 * Renames handles with accents or other characters to plain a-z, 0-9 and hyphens
 * ("…-cápsulas" -> "…-capsulas"). The `handlesNormalized` hook receives every
 * rename (`{ id, from, to }`), for example to store a redirect from the old URL.
 */
export const normalizeHandlesWorkflow = createWorkflow(
  normalizeHandlesWorkflowId,
  (input: NormalizeHandlesWorkflowInput) => {
    const renames = getHandleRenamesStep(input);
    const updated = updateHandlesStep({ entity: input.entity, renames });

    const handlesNormalized = createHook("handlesNormalized", {
      entity: input.entity,
      renames: updated,
    });

    return new WorkflowResponse(updated, { hooks: [handlesNormalized] });
  },
);
