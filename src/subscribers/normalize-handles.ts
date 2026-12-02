import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { CREATED_EVENTS, entityForEvent } from "../utils/handles";
import { normalizeHandlesWorkflow } from "../workflows/normalize-handles";

// New products, categories and collections (admin, CSV import, sync) get a plain
// ASCII handle. Only on create: renaming a live record would break URLs search
// engines already have.
export default async function normalizeHandlesHandler({
  event: { name, data },
  container,
}: SubscriberArgs<{ id: string | string[] }>) {
  const entity = entityForEvent(name);
  if (!entity) {
    return;
  }

  await normalizeHandlesWorkflow(container).run({
    input: { entity, ids: ([] as string[]).concat(data.id) },
  });
}

export const config: SubscriberConfig = {
  event: CREATED_EVENTS,
};
