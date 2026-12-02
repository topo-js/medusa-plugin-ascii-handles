import { entityForEvent } from "../handles";

describe("entityForEvent", () => {
  it("maps created events to the entity to fix", () => {
    expect(entityForEvent("product.created")).toBe("product");
    expect(entityForEvent("product-category.created")).toBe("product_category");
    expect(entityForEvent("product-collection.created")).toBe(
      "product_collection",
    );
    expect(entityForEvent("product.updated")).toBeUndefined();
  });
});
