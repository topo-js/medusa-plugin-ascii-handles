import type { MedusaContainer } from "@medusajs/framework/types";
import {
  updateCollectionsWorkflow,
  updateProductCategoriesWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows";

type Rename = (
  container: MedusaContainer,
  id: string,
  handle: string,
) => Promise<unknown>;

// Renames go through Medusa's update workflows, so `*.updated` subscribers
// (cache, search index) and the workflows' own hooks run.
const ENTITIES = {
  product: {
    event: "product.created",
    rename: ((container, id, handle) =>
      updateProductsWorkflow(container).run({
        input: { selector: { id }, update: { handle } },
      })) as Rename,
  },
  product_category: {
    event: "product-category.created",
    rename: ((container, id, handle) =>
      updateProductCategoriesWorkflow(container).run({
        input: { selector: { id }, update: { handle } },
      })) as Rename,
  },
  product_collection: {
    event: "product-collection.created",
    rename: ((container, id, handle) =>
      updateCollectionsWorkflow(container).run({
        input: { selector: { id }, update: { handle } },
      })) as Rename,
  },
};

/** Query entity names whose handles the plugin normalizes. */
export type HandleEntity = keyof typeof ENTITIES;

export const HANDLE_ENTITIES = Object.keys(ENTITIES) as HandleEntity[];

export const CREATED_EVENTS = HANDLE_ENTITIES.map((e) => ENTITIES[e].event);

/** "product-category.created" -> "product_category" */
export const entityForEvent = (name: string) =>
  HANDLE_ENTITIES.find((entity) => ENTITIES[entity].event === name);

export const renameHandle = (
  container: MedusaContainer,
  entity: HandleEntity,
  id: string,
  handle: string,
) => ENTITIES[entity].rename(container, id, handle);
