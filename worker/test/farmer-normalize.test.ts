import { describe, expect, it } from "vitest";
import { cleanCoord, cleanText, parseForecast, parseGeocode, parseMandiRecords } from "../src/farmer/normalize";

describe("cleanText", () => {
  it("trim aur spaces ek karta hai, galat akshar ya bahut lamba ho to null", () => {
    expect(cleanText("  Uttar   Pradesh ")).toBe("Uttar Pradesh");
    expect(cleanText("Agra")).toBe("Agra");
    expect(cleanText("आलू")).toBe("आलू");
    expect(cleanText("<script>")).toBeNull();
    expect(cleanText("")).toBeNull();
    expect(cleanText("a".repeat(61))).toBeNull();
    expect(cleanText(42)).toBeNull();
  });
});

describe("cleanCoord", () => {
  it("sahi range ke number ya string, baaki null", () => {
    expect(cleanCoord("26.85", -90, 90)).toBe(26.85);
    expect(cleanCoord(80.9499, -180, 180)).toBe(80.9499);
    expect(cleanCoord("999", -90, 90)).toBeNull();
    expect(cleanCoord("abc", -90, 90)).toBeNull();
    expect(cleanCoord("", -90, 90)).toBeNull();
  });
});

describe("parseMandiRecords", () => {
  it("data.gov.in ke records saaf karke ₹ prati quintal ke number deta hai", () => {
    const rows = parseMandiRecords({
      records: [
        {
          state: "Uttar Pradesh",
          district: "Agra",
          market: "Agra",
          commodity: "Potato",
          variety: "Other",
          arrival_date: "02/12/2026",
          min_price: "800",
          max_price: "1,000",
          modal_price: "900",
        },
        { market: "", commodity: "Onion" },
        { market: "Kanpur", commodity: "Onion", min_price: "x" },
      ],
    });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      state: "Uttar Pradesh",
      district: "Agra",
      market: "Agra",
      commodity: "Potato",
      variety: "Other",
      arrivalDate: "02/12/2026",
      minPrice: 800,
      maxPrice: 1000,
      modalPrice: 900,
    });
    expect(rows[1]!.minPrice).toBeNull();
  });

  it("galat shape par khaali list, koi bhaav nahi banta", () => {
    expect(parseMandiRecords(null)).toEqual([]);
    expect(parseMandiRecords({ records: "nahi" })).toEqual([]);
    expect(parseMandiRecords({})).toEqual([]);
  });
});

describe("parseForecast", () => {
  it("parallel arrays ko din-wise list banata hai, adhoora din chhod deta hai", () => {
    const days = parseForecast({
      daily: {
        time: ["2026-12-02", "2026-12-03", ""],
        temperature_2m_max: [22.4, null, 20],
        temperature_2m_min: [8.1, 7, 6],
        precipitation_sum: [0, 2.5, 0],
        precipitation_probability_max: [5, 60, 10],
      },
    });
    expect(days).toHaveLength(2);
    expect(days[0]).toEqual({ date: "2026-12-02", tempMax: 22.4, tempMin: 8.1, rainMm: 0, rainChancePct: 5 });
    expect(days[1]!.tempMax).toBeNull();
  });

  it("daily na ho to khaali", () => {
    expect(parseForecast({})).toEqual([]);
  });
});

describe("parseGeocode", () => {
  it("naam, coordinates aur admin area, bina sahi coordinates ke entry chhod kar", () => {
    const places = parseGeocode({
      results: [
        { name: "Lucknow", latitude: 26.85, longitude: 80.95, admin1: "Uttar Pradesh", admin2: "Lucknow" },
        { name: "Bad", latitude: "x", longitude: 80 },
      ],
    });
    expect(places).toEqual([{ name: "Lucknow", admin: "Lucknow, Uttar Pradesh", latitude: 26.85, longitude: 80.95 }]);
    expect(parseGeocode({})).toEqual([]);
  });
});
