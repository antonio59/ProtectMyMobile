import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  stripHtml,
  stripScrapeArtifacts,
  sanitizeNewsText,
  isThinOrGarbageBody,
  displaySourceName,
  outletFromTitle,
  relatedStoriesHeading,
} from "./sanitize.ts";

describe("stripHtml", () => {
  it("removes script and style inner text, not just the tags", () => {
    const html = `
      <p>Useful paragraph.</p>
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"VideoObject"}</script>
      <style>.secret { color: red }</style>
    `;
    const text = stripHtml(html);
    assert.match(text, /Useful paragraph/);
    assert.doesNotMatch(text, /@context/);
    assert.doesNotMatch(text, /VideoObject/);
    assert.doesNotMatch(text, /color: red/);
  });
});

describe("stripScrapeArtifacts", () => {
  it("drops raw JSON-LD and leftover video-player JavaScript", () => {
    const raw =
      '{"@context":"https://schema.org","@type":"VideoObject","name":"Met Police adds to electric motorbike fleet"} To view this video please enable JavaScript, and consider upgrading to a web browser that supports HTML5 video window.addEventListener(\'metroVideo:relatedVideosCarouselLoaded\', function(data) { return; }';
    const cleaned = stripScrapeArtifacts(raw);
    assert.equal(cleaned, "");
  });

  it("strips Jina Reader Title/URL Source headers", () => {
    const raw = [
      "Title: Google News",
      "URL Source: http://news.google.com/rss/articles/CBMixAFBVV95cUxP",
      "Markdown Content:",
      "Police are looking for a pair after a mobile phone was stolen from a shop in Smethwick on Saturday afternoon, West Midlands Police said.",
    ].join("\n");
    const cleaned = stripScrapeArtifacts(raw);
    assert.match(cleaned, /Police are looking for a pair/);
    assert.doesNotMatch(cleaned, /Title:/i);
    assert.doesNotMatch(cleaned, /URL Source/i);
    assert.equal(cleaned.toLowerCase().includes("news.google.com"), false);
    assert.doesNotMatch(cleaned, /Markdown Content/i);
  });
});

describe("sanitizeNewsText", () => {
  it("returns a clean prose body from mixed HTML and Jina headers", () => {
    const cleaned = sanitizeNewsText(
      "<p>Title: Google News</p><p>URL Source: http://news.google.com/rss/articles/abc</p><p>Officers have arrested two men in central London after a phone was snatched near Oxford Street.</p>",
    );
    assert.match(cleaned, /Officers have arrested two men/);
    assert.doesNotMatch(cleaned, /Google News/);
  });
});

describe("isThinOrGarbageBody", () => {
  it("treats a title-only stub as thin", () => {
    const title =
      "iPhone users told to take 3 steps to protect bank accounts if phone is snatched - The Mirror";
    assert.equal(isThinOrGarbageBody(`${title} The Mirror`, title), true);
  });

  it("treats JSON-LD as garbage even when some words follow", () => {
    const body =
      '{"@context":"https://schema.org","@type":"VideoObject","name":"Met Police adds to electric motorbike fleet"}';
    assert.equal(isThinOrGarbageBody(body, "Met Police unveils new unit"), true);
  });

  it("keeps a real short summary", () => {
    const title = "Met Police unveils new e-bike unit";
    const body =
      "The Metropolitan Police has expanded its fleet of electric bikes to chase phone-snatchers through central London. Officers said the lighter machines can follow thieves down alleys and onto pavements where patrol cars cannot go, after a trial in the West End. The force reported dozens of arrests during the pilot and plans to deploy the unit more widely this year.";
    assert.equal(isThinOrGarbageBody(body, title), false);
  });
  it("keeps a real summary that arrived with Jina Reader headers", () => {
    const raw = `Title: Google News
URL Source: http://news.google.com/rss/articles/CBMixAFBVV95cUxP
Markdown Content:
Police in Smethwick have charged a man after a series of phone snatches near the High Street. Officers said the suspect was arrested on Thursday evening and will appear in court next week.`;
    assert.equal(
      isThinOrGarbageBody(raw, "Man charged after Smethwick phone snatches - Express and Star"),
      false,
    );
  });

});

describe("displaySourceName", () => {
  it("uses a real stored outlet name", () => {
    assert.equal(
      displaySourceName({ sourceName: "Evening Standard", title: "A story - The Sun" }),
      "Evening Standard",
    );
  });

  it("recovers the outlet from a headline suffix when stored as News Feed", () => {
    assert.equal(
      displaySourceName({
        sourceName: "News Feed",
        sourceUrl: "https://news.google.com/rss/articles/CBMiabc",
        title: "iPhone users told to take 3 steps to protect bank accounts if phone is snatched - The Mirror",
      }),
      "The Mirror",
    );
  });

  it("maps dailymail.com in a headline suffix", () => {
    assert.equal(
      outletFromTitle(
        "Crackdown on the e-bike phone muggers terrorising London - dailymail.com",
      ),
      "Daily Mail",
    );
  });

  it("derives the outlet from a publisher URL when the name is generic", () => {
    assert.equal(
      displaySourceName({
        sourceName: "News Feed",
        sourceUrl: "https://www.standard.co.uk/news/crime/phone-theft-article.html",
        title: "Minister describes chasing down London thief",
      }),
      "Evening Standard",
    );
  });

  it("does not treat news.google.com as the publisher", () => {
    assert.equal(
      displaySourceName({
        sourceName: "News Feed",
        sourceUrl: "https://news.google.com/rss/articles/CBMiabc",
        title: "A story with no outlet suffix",
      }),
      "",
    );
  });
});

describe("relatedStoriesHeading", () => {
  it("does not render More Newss", () => {
    assert.equal(relatedStoriesHeading("News"), "More stories");
  });

  it("pluralises regular labels and leaves existing plurals alone", () => {
    assert.equal(relatedStoriesHeading("Arrest"), "More Arrests");
    assert.equal(relatedStoriesHeading("Law Change"), "More Law Changes");
    assert.equal(relatedStoriesHeading("Statistics"), "More statistics");
    assert.equal(relatedStoriesHeading("Tip"), "More tips");
  });
});
