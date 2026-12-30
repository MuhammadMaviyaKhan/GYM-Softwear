const { zipSync, strToU8 } = require("fflate");
function workbook(rows) {
  const base = "http://schemas.openxmlformats.org/";
  const sheet = base + "spreadsheetml/2006/main";
  const rel = base + "officeDocument/2006/relationships";
  const type = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const relationships = (target, kind) =>
    '<Relationships xmlns="' +
    base +
    'package/2006/relationships"><Relationship Id="rId1" Target="' +
    target +
    '" Type="' +
    rel +
    "/" +
    kind +
    '"/></Relationships>';
  const escape = (s) =>
    s
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const cell = (x, i) =>
    '<c r="' +
    String.fromCharCode(65 + i) +
    n +
    '" ' +
    (typeof x === "number"
      ? 't="n"><v>' + x + "</v>"
      : 't="inlineStr"><is><t xml:space="preserve">' +
        escape(x) +
        "</t></is>") +
    "</c>";
  let n = 0;
  const data = rows
    .map((r) => '<row r="' + ++n + '">' + r.map(cell).join("") + "</row>")
    .join("");
  return zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="' +
        base +
        'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="' +
        type +
        'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' +
        type +
        'worksheet+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(relationships("xl/workbook.xml", "officeDocument")),
    "xl/workbook.xml": strToU8(
      '<workbook xmlns="' +
        sheet +
        '" xmlns:r="' +
        rel +
        '"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      relationships("worksheets/sheet1.xml", "worksheet"),
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      '<worksheet xmlns="' +
        sheet +
        '"><cols><col min="1" max="8" width="24" customWidth="1"/></cols><sheetData>' +
        data +
        "</sheetData></worksheet>",
    ),
  });
}
module.exports = workbook;
