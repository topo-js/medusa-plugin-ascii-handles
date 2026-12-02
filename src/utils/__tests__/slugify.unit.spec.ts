import { asciiHandle, slugify } from "../slugify";

describe("slugify", () => {
  it.each([
    ["IVB Magnesio Total 2x180 Cápsulas", "ivb-magnesio-total-2x180-capsulas"],
    ["Œnobiol Solaire", "oenobiol-solaire"],
    ["Weiß Ølstykke Łódź", "weiss-olstykke-lodz"],
    ["100% Natural", "100-natural"],
    ["Gel  50ml_+_regalo", "gel-50ml-regalo"],
    ["higiene-íntima", "higiene-intima"],
    ["™", ""],
  ])("%s -> %s", (text, slug) => {
    expect(slugify(text)).toBe(slug);
  });
});

describe("asciiHandle", () => {
  it("strips accents and other characters", () => {
    expect(asciiHandle("ivb-magnesio-total-2x180-cápsulas", new Set())).toBe(
      "ivb-magnesio-total-2x180-capsulas",
    );
    expect(asciiHandle("Piñas_Ácidas", new Set())).toBe("pinas-acidas");
  });

  it("leaves plain handles and ones with nothing left alone", () => {
    expect(asciiHandle("ivb-magnesio-total-60-cap", new Set())).toBeNull();
    expect(asciiHandle("™", new Set())).toBeNull();
  });

  it("adds a suffix when the result is taken", () => {
    const taken = new Set(["gel-crema", "gel-crema-2"]);
    expect(asciiHandle("gel-cremá", taken)).toBe("gel-crema-3");
  });
});
