import { describe, expect, it } from "vitest";
import { parseImageInput, sanitizeFormFields } from "../src/form-fill";

describe("sanitizeFormFields: udhar_reminder", () => {
  it("sahi khaane bharta hai, phone 10 digit", () => {
    const raw = 'पढ़ लिया: {"name": " रमेश कुमार ", "phone": "+91 98765-43210", "amount": "1,250"}';
    expect(sanitizeFormFields("udhar_reminder", raw)).toEqual({
      name: "रमेश कुमार",
      phone: "9876543210",
      amount: 1250,
    });
  });
  it("galat value chhod deta hai", () => {
    const raw = '{"name": "A", "phone": "123", "amount": -5}';
    expect(sanitizeFormFields("udhar_reminder", raw)).toEqual({});
  });
  it("JSON na ho to khaali", () => {
    expect(sanitizeFormFields("udhar_reminder", "koi jawab nahi")).toEqual({});
    expect(sanitizeFormFields("udhar_reminder", "{bad json}")).toEqual({});
  });
});

describe("sanitizeFormFields: profit_calculator", () => {
  it("platform sirf list se, percent range mein", () => {
    const raw = '{"platform": "Meesho", "costPrice": 60, "sellingPrice": 100, "commissionPercent": 150, "shippingCost": 40, "gstPercent": 18}';
    expect(sanitizeFormFields("profit_calculator", raw)).toEqual({
      platform: "Meesho",
      costPrice: 60,
      sellingPrice: 100,
      shippingCost: 40,
      gstPercent: 18,
    });
  });
  it("ajeeb platform chhod deta hai", () => {
    expect(sanitizeFormFields("profit_calculator", '{"platform": "Snapdeal", "costPrice": 5}')).toEqual({
      costPrice: 5,
    });
  });
});

describe("parseImageInput", () => {
  it("sahi mime aur base64", () => {
    expect(parseImageInput({ mimeType: "image/png", base64: "QUJD" })).toEqual({ mimeType: "image/png", base64: "QUJD" });
  });
  it("galat mime, khaali ya badi base64, ya ajeeb characters", () => {
    expect(parseImageInput({ mimeType: "image/gif", base64: "QUJD" })).toBeNull();
    expect(parseImageInput({ mimeType: "image/png", base64: "" })).toBeNull();
    expect(parseImageInput({ mimeType: "image/png", base64: "a b!" })).toBeNull();
    expect(parseImageInput({ mimeType: "image/png", base64: "A".repeat(3_000_001) })).toBeNull();
  });
});
