const fs = require("fs");
(async () => {
  const ico = (await import("png-to-ico")).default;
  const png = await require("sharp")(
    Buffer.from(
      '<svg width="256" height="256" xmlns="http://www.w3.org/2000/svg"><rect width="256" height="256" rx="54" fill="#132D28"/><path fill="#C6FA68" d="M42 202L88 54H126L80 202ZM130 202L176 54H214L168 202Z"/></svg>',
    ),
  )
    .png()
    .toBuffer();
  fs.writeFileSync("icon.ico", await ico(png));
})();
