import path from "path";
import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import asciiHandles from "@topo-js/medusa-plugin-ascii-handles/migration-scripts/ascii-handles";
// Import the workflow file directly, as a project's hook would (see the README).
import { normalizeHandlesWorkflow } from "@topo-js/medusa-plugin-ascii-handles/workflows/normalize-handles";
import { createAdminHeaders } from "../helpers/auth";

jest.setTimeout(120 * 1000);

type Headers = { headers: Record<string, string> };

// What a project's hook would receive, see the plugin README.
const hookCalls: { entity: string; renames: unknown[] }[] = [];

normalizeHandlesWorkflow.hooks.handlesNormalized(({ entity, renames }) => {
  hookCalls.push({ entity, renames });
});

// Subscribers run after the request returns.
const eventually = async (check: () => Promise<void>) => {
  for (let i = 0; ; i++) {
    try {
      return await check();
    } catch (e) {
      if (i > 40) {
        throw e;
      }

      await new Promise((r) => setTimeout(r, 250));
    }
  }
};

medusaIntegrationTestRunner({
  cwd: path.join(__dirname, "../app"),
  env: {},
  testSuite: ({ api, getContainer }) => {
    describe("ASCII handles", () => {
      let admin: Headers;

      beforeEach(async () => {
        admin = await createAdminHeaders(getContainer());
        hookCalls.length = 0;
      });

      it("normalizes the handle of a new product and calls the hook", async () => {
        const { data } = await api.post(
          "/admin/products",
          {
            title: "Magnesio 180 Cápsulas",
            options: [{ title: "Default", values: ["Default"] }],
          },
          admin,
        );

        await eventually(async () => {
          const res = await api.get(
            `/admin/products/${data.product.id}`,
            admin,
          );
          expect(res.data.product.handle).toBe("magnesio-180-capsulas");
        });

        expect(hookCalls).toContainEqual({
          entity: "product",
          renames: [
            {
              id: data.product.id,
              from: data.product.handle,
              to: "magnesio-180-capsulas",
            },
          ],
        });
      });

      it("normalizes new categories and collections, with a suffix when taken", async () => {
        await api.post(
          "/admin/product-categories",
          { name: "Higiene", handle: "higiene-intima" },
          admin,
        );
        const category = await api.post(
          "/admin/product-categories",
          { name: "Higiene Íntima" },
          admin,
        );
        const collection = await api.post(
          "/admin/collections",
          { title: "Œnobiol Sol & Piel" },
          admin,
        );

        await eventually(async () => {
          const res = await api.get(
            `/admin/product-categories/${category.data.product_category.id}`,
            admin,
          );
          expect(res.data.product_category.handle).toBe("higiene-intima-2");
        });

        await eventually(async () => {
          const res = await api.get(
            `/admin/collections/${collection.data.collection.id}`,
            admin,
          );
          expect(res.data.collection.handle).toBe("oenobiol-sol-piel");
        });
      });

      it("leaves edited handles alone; the migration script fixes them", async () => {
        const { data } = await api.post(
          "/admin/collections",
          { title: "Te verde", handle: "te-verde" },
          admin,
        );
        await api.post(
          `/admin/collections/${data.collection.id}`,
          { handle: "té-verde" },
          admin,
        );

        // Give the subscribers a moment: nothing listens to *.updated.
        await new Promise((r) => setTimeout(r, 1000));
        const edited = await api.get(
          `/admin/collections/${data.collection.id}`,
          admin,
        );
        expect(edited.data.collection.handle).toBe("té-verde");

        await asciiHandles({ container: getContainer() });

        const fixed = await api.get(
          `/admin/collections/${data.collection.id}`,
          admin,
        );
        expect(fixed.data.collection.handle).toBe("te-verde");
      });
    });
  },
});
