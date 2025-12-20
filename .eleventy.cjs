const objects = require("./src/_data/objects.json");

module.exports = function (eleventyConfig) {

  eleventyConfig.addGlobalData("objects", objects);

  return {
    dir: {
      input: "src",
      includes: "_includes",
      output: "_site"
    }
  };
};
