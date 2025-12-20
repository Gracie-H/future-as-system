module.exports = function (eleventyConfig) {

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });


  eleventyConfig.setPathPrefix("/future-as-system/");

  return {
    dir: {
      input: "src",
      output: "_docs",
      includes: "_includes",
      data: "_data",
    },
  };
};
