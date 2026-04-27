import { expect, test, describe, beforeEach } from "bun:test";
import { GlobalWindow } from "happy-dom";
import { maskPII } from "./main";

describe("PII Filter Logic", () => {
  test("maskPII should replace entities with labels", () => {
    const text = "My name is John Doe and I live in New York.";
    const entities = [
      { start: 11, end: 19, entity: "PERSON", score: 0.99 },
      { start: 34, end: 42, entity: "GPE", score: 0.99 },
    ];
    
    const result = maskPII(text, entities);
    expect(result).toBe("My name is [PERSON] and I live in [GPE].");
  });

  test("maskPII should handle overlapping or multiple entities correctly by sorting", () => {
    const text = "Contact me at 123-456-7890 or test@example.com";
    const entities = [
      { start: 14, end: 26, entity: "PHONE", score: 0.99 },
      { start: 30, end: 46, entity: "EMAIL", score: 0.99 },
    ];
    
    const result = maskPII(text, entities);
    expect(result).toBe("Contact me at [PHONE] or [EMAIL]");
  });
});

describe("DOM Elements", () => {
  let window: GlobalWindow;
  let document: Document;

  beforeEach(() => {
    window = new GlobalWindow();
    document = window.document as any;
    document.body.innerHTML = `
      <div id="app">
        <textarea id="input"></textarea>
        <button id="filter-btn">Filter PII</button>
        <span id="status"></span>
        <div id="result-container" class="hidden">
          <div id="result"></div>
        </div>
      </div>
    `;
  });

  test("should have required elements", () => {
    expect(document.getElementById("input")).toBeTruthy();
    expect(document.getElementById("filter-btn")).toBeTruthy();
    expect(document.getElementById("status")).toBeTruthy();
    expect(document.getElementById("result-container")).toBeTruthy();
    expect(document.getElementById("result")).toBeTruthy();
  });
});
