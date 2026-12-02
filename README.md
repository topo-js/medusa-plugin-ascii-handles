# @topo-js/medusa-plugin-ascii-handles

Medusa 2 plugin that keeps the handles (URL slugs) of products, product categories and collections to plain `a-z`, `0-9` and `-`.

Medusa fills a missing handle from the title and keeps accents: `toHandle` for products (`magnesio-180-cápsulas`), `kebabCase` for categories and collections (`higiene-íntima`, which also keeps punctuation). URLs with non-ASCII characters break easily: browsers, CDNs and frameworks disagree on when to percent-encode them (Next.js 16 hands some route code the still-encoded `c%C3%A1psulas`).

## Install

```bash
npm install @topo-js/medusa-plugin-ascii-handles
```

```ts
// medusa-config.ts
module.exports = defineConfig({
  // ...
  plugins: [{ resolve: "@topo-js/medusa-plugin-ascii-handles", options: {} }],
});
```

```bash
npx medusa db:migrate
```

`db:migrate` runs the plugin's migration script once, which fixes the handles of existing records (see below).

## What it does

- **New records:** a subscriber on `product.created`, `product-category.created` and `product-collection.created` transliterates the new record's handle with [`slugify`](https://github.com/simov/slugify) (`cápsulas` → `capsulas`, `Œnobiol` → `oenobiol`, `ß` → `ss`). Any other character is a separator (`100% natural` → `100-natural`). This covers the admin, CSV imports and any sync. A handle that is already taken gets `-2`, `-3`…
- **Existing records:** the migration script `ascii-handles` runs once on `npx medusa db:migrate` and does the same to every product, category and collection.
- **Edits are left alone.** A handle changed later by hand stays as it is: renaming a live record would break URLs search engines and shared links already have.

Renames go through Medusa's own update workflows (`updateProductsWorkflow`, `updateProductCategoriesWorkflow`, `updateCollectionsWorkflow`), so `*.updated` subscribers (cache, search index) see them. A handle with nothing left after transliteration (`™`) is left as it is.

No options.

## Workflows

```ts
import { normalizeHandlesWorkflow } from "@topo-js/medusa-plugin-ascii-handles/workflows";

// Every product (leave out `ids`), or only some records.
const { result } = await normalizeHandlesWorkflow(container).run({
  input: { entity: "product", ids: ["prod_123"] },
});
// result: [{ id: "prod_123", from: "té-verde", to: "te-verde" }]
```

| Workflow                   | Input                                                                  | Hook                | Hook data                                                   |
| -------------------------- | ---------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------- |
| `normalizeHandlesWorkflow` | `entity` (`product`, `product_category`, `product_collection`), `ids?` | `handlesNormalized` | `entity`, `renames` (`{ id, from, to }[]`, empty when none) |

Steps: `getHandleRenamesStep` (finds the records to rename and their free ASCII handle) and `updateHandlesStep` (renames them; compensation puts the old handles back).

## Extend

Store a redirect from the old URL whenever a handle changes:

```ts
// src/workflows/hooks/handles-normalized.ts
import { normalizeHandlesWorkflow } from "@topo-js/medusa-plugin-ascii-handles/workflows/normalize-handles";

normalizeHandlesWorkflow.hooks.handlesNormalized(
  async ({ entity, renames }, { container }) => {
    if (entity !== "product") {
      return;
    }

    const redirects = container.resolve("redirect"); // your own module
    await redirects.createRedirects(
      renames.map(({ from, to }) => ({
        from: `/products/${from}`,
        to: `/products/${to}`,
      })),
    );
  },
);
```

Import the workflow file directly, not the `workflows` index, like the example.

## Use in your own models

For your own models, normalize the handle where you create it, in your own workflow, instead of fixing it afterwards with a subscriber (the plugin's subscriber exists only because product, category and collection creation are Medusa's workflows). The plugin exports the same pure functions it uses, with no Medusa imports:

```ts
// src/workflows/create-stores.ts
import { transform } from "@medusajs/framework/workflows-sdk";
import { slugify } from "@topo-js/medusa-plugin-ascii-handles/utils";

const stores = transform(input, ({ stores }) =>
  stores.map((store) => ({
    ...store,
    handle: slugify(store.handle ?? store.title),
  })),
);
const created = createStoresStep(stores);
```

| Function                     | Returns                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `slugify(text)`              | `"Œnobiol Sol & Piel 100%"` → `"oenobiol-sol-piel-100"`; `""` when nothing is left (`"™"`)                                       |
| `asciiHandle(handle, taken)` | the ASCII handle, with `-2`, `-3`… when it is in the `taken` set; `null` when `handle` is already plain ASCII or nothing is left |

Leave collisions to the model's `.unique()` handle, or load the taken handles and use `asciiHandle`.

## Development

```bash
npm install
npm run build                       # medusa plugin:build, into .medusa/server
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration:http       # needs Postgres and a build; CI runs it on every push
```

The HTTP integration tests boot a bare Medusa app (`integration-tests/app/medusa-config.ts`) that loads the plugin from its build, so run `npm run build` first. Integration tests create their own database with `DB_HOST`, `DB_PORT`, `DB_USERNAME` and `DB_PASSWORD` (default `postgres` on `localhost:5432`).

To try it in a Medusa app while developing, run `npx medusa plugin:publish` here and `npx medusa plugin:add @topo-js/medusa-plugin-ascii-handles` in the app, then `npm run dev` here to rebuild on change.

## Release

```bash
npm version minor        # or patch / major
git push --follow-tags   # the Release workflow publishes the tag to npm
```

The workflow publishes with npm [Trusted Publishing](https://docs.npmjs.com/trusted-publishers), no token: the package's settings on npmjs.com trust this repository and `release.yml`.

## License

MIT
