import { expect, it } from "vitest";
import HomePage from "@/app/page";
import { renderPage } from "./helpers/render";

it("carries impact.com's verification tag on the home page", async () => {
  expect(await renderPage(HomePage)).toContain(
    '<meta name="impact-site-verification" value="527ac271-80d1-4abd-aeba-ad3dd9e65407"/>',
  );
});
