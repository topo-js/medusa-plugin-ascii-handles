import type { MedusaContainer } from "@medusajs/framework/types";
import { HANDLE_ENTITIES } from "../utils/handles";
import { normalizeHandlesWorkflow } from "../workflows/normalize-handles";

// Runs once on `medusa db:migrate`: records created before the plugin was installed.
export default async function asciiHandles({
  container,
}: {
  container: MedusaContainer;
}) {
  for (const entity of HANDLE_ENTITIES) {
    await normalizeHandlesWorkflow(container).run({ input: { entity } });
  }
}
