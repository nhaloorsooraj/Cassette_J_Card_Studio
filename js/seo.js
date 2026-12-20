
/*
====================================================
 J CARD STUDIO — SEO CONFIGURATION
 Author: Sooraj Nhaloor
 Website: Cassette J-Card Maker
====================================================
*/
/* 
(() => {
  "use strict";

  // ================================================
  // 1. WEBSITE CONFIGURATION
  // ================================================

  const SEO = {
    name: "J Card Studio",

    title:
      "J Card Studio – Free Online Cassette J-Card Maker",

    description:
      "Create custom cassette J-cards online with J Card Studio. Design cassette covers, edit tracklists, customize typography, create cassette labels and export print-ready artwork and PDFs for free.",

    url:
      "https://nhaloorsooraj.github.io/Cassette_J_Card_Studio/",

    author: "Sooraj Nhaloor",

    keywords: [
      "J Card Studio",
      "Cassette J Card Maker",
      "Free Cassette J Card Maker",
      "Online Cassette Artwork Maker",
      "Cassette Cover Designer",
      "Printable Cassette J Card",
      "Cassette Insert Maker",
      "Cassette Label Maker",
      "Cassette Artwork Studio"
    ]
  };


  // ================================================
  // 2. UPDATE PAGE TITLE
  // ================================================

  document.title = SEO.title;


  // ================================================
  // 3. META TAG MANAGER
  // ================================================

  function setMeta(attribute, key, content) {

    let element = document.head.querySelector(
      `meta[${attribute}="${key}"]`
    );

    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attribute, key);
      document.head.appendChild(element);
    }

    element.setAttribute("content", content);
  }


  // ================================================
  // 4. PRIMARY SEO METADATA
  // ================================================

  setMeta(
    "name",
    "description",
    SEO.description
  );

  setMeta(
    "name",
    "author",
    SEO.author
  );

  setMeta(
    "name",
    "robots",
    "index, follow, max-image-preview:large"
  );

  setMeta(
    "name",
    "keywords",
    SEO.keywords.join(", ")
  );


  // ================================================
  // 5. CANONICAL URL
  // ================================================

  let canonical = document.head.querySelector(
    'link[rel="canonical"]'
  );

  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }

  canonical.href = SEO.url;


  // ================================================
  // 6. OPEN GRAPH — FACEBOOK / SOCIAL SHARING
  // ================================================

  setMeta("property", "og:type", "website");

  setMeta("property", "og:site_name", SEO.name);

  setMeta("property", "og:title", SEO.title);

  setMeta("property", "og:description", SEO.description);

  setMeta("property", "og:url", SEO.url);


  // ================================================
  // 7. TWITTER / X METADATA
  // ================================================

  setMeta(
    "name",
    "twitter:card",
    "summary"
  );

  setMeta(
    "name",
    "twitter:title",
    SEO.title
  );

  setMeta(
    "name",
    "twitter:description",
    SEO.description
  );


  // ================================================
  // 8. STRUCTURED DATA — GOOGLE
  // ================================================

  const structuredData = {
    "@context": "https://schema.org",

    "@type": "SoftwareApplication",

    "name": SEO.name,

    "alternateName": [
      "J-Card Maker",
      "Cassette J-Card Maker",
      "Cassette Artwork Studio"
    ],

    "url": SEO.url,

    "description": SEO.description,

    "applicationCategory": "DesignApplication",

    "operatingSystem": "Any",

    "author": {
      "@type": "Person",
      "name": SEO.author
    },

    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "EUR"
    }
  };


  // ================================================
  // 9. INSERT STRUCTURED DATA
  // ================================================

  let schema = document.getElementById(
    "jcard-structured-data"
  );

  if (!schema) {
    schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.id = "jcard-structured-data";
    document.head.appendChild(schema);
  }

  schema.textContent = JSON.stringify(structuredData);


// ================================================
// WEBSITE STRUCTURED DATA — J CARD STUDIO
// ================================================

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",

  "name": "J Card Studio",

  "alternateName": [
    "J-Card Maker",
    "Cassette Artwork Studio"
  ],

  "url": "https://nhaloorsooraj.github.io/Cassette_J_Card_Studio/",

  "description":
    "J Card Studio is a free online cassette J-card maker for designing cassette covers, tracklists, labels and printable cassette artwork.",

  "inLanguage": "en",

  "creator": {
    "@type": "Person",
    "name": "Sooraj Nhaloor"
  }
};

// Insert WebSite schema into document

let websiteScript = document.getElementById(
  "jcard-website-schema"
);

if (!websiteScript) {
  websiteScript = document.createElement("script");
  websiteScript.type = "application/ld+json";
  websiteScript.id = "jcard-website-schema";
  document.head.appendChild(websiteScript);
}

websiteScript.textContent = JSON.stringify(websiteSchema);

  // ================================================
  // 10. DEBUG INFORMATION
  // ================================================

  console.info(
    "J Card Studio SEO configuration loaded."
  );

})();
*/
