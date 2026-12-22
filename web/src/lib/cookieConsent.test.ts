// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { COOKIE_CONSENT_KEY, readCookieChoice, writeCookieChoice } from "./cookieConsent";

describe("cookie sahmati", () => {
  it("pehle koi faisla nahi: null", () => {
    expect(readCookieChoice(window.localStorage)).toBeNull();
  });

  it("'all' aur 'essential' save hote hain aur padhe jaate hain", () => {
    writeCookieChoice("all", window.localStorage);
    expect(window.localStorage.getItem(COOKIE_CONSENT_KEY)).toBe("all");
    expect(readCookieChoice(window.localStorage)).toBe("all");
    writeCookieChoice("essential", window.localStorage);
    expect(readCookieChoice(window.localStorage)).toBe("essential");
  });

  it("galat value par null", () => {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, "kuch-aur");
    expect(readCookieChoice(window.localStorage)).toBeNull();
  });
});
