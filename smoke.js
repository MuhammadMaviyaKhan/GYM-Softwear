const { _electron } = require("playwright"),
  fs = require("fs"),
  path = require("path");
(async () => {
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "rep-ui-"));
  const exe = process.argv[2];
  const launch = () =>
    _electron.launch({
      executablePath: exe || require("electron"),
      args: [...(exe ? [] : ["."]), "--user-data-dir=" + dir],
      env: { ...process.env, DESK_TEST: dir },
      timeout: 90000,
    });
  let app = await launch();
  try {
    let p = await app.firstWindow();
    p.setDefaultTimeout(15000);
    p.on("pageerror", (error) => console.error(error));
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const fill = (key, v) => p.locator('[name="' + key + '"]').fill(v);
    const auth = async () => {
      await fill("name", "owner");
      await fill("password", "testing12345");
    };
    try {
      await auth();
      await click("Create account");
      await click("Edit");
      await fill("price", "350");
      await click("Save plan");
      await p.locator("nav button").nth(1).click();
      await click("Add member");
      await fill("name", "Smoke User");
      await fill("phone", "03001234567");
      if (await p.locator("[name=code]").count())
        throw Error("Unexpected card field");
      await click("Save");
      await click("Collect");
      await fill("amount", "250");
      await click("Confirm payment");
      await p.getByText("Balance PKR 100").waitFor();
      await app.evaluate(({ dialog }, folder) => {
        dialog.showSaveDialog = async (_, opts) => ({
          filePath: folder + "/" + opts.defaultPath,
        });
      }, dir);
      await click("Save PDF");
      await p.waitForFunction(
        () =>
          document.querySelector("[role=alert]")?.textContent ===
          "Document sent",
      );
      if (
        !fs
          .readFileSync(path.join(dir, "REP DESK.pdf"))
          .toString("ascii", 0, 4)
          .startsWith("%PDF")
      )
        throw Error("PDF");

      await p.keyboard.press("Escape");
      await p.locator("nav button").nth(2).click();
      let input = p.getByPlaceholder(/Scan QR/);
      for (const [code, msg] of [
        ["001", "valid member ID"],
        ["RD-1", "Checked in"],
        ["RD-1", "Already inside"],
      ]) {
        await input.fill(code);
        await input.press("Enter");
        await p.locator(".result").filter({ hasText: msg }).waitFor();
      }
      const result = async (text) =>
        p.locator(".result").filter({ hasText: text }).waitFor();
      await p.locator(".inside-list button.depart").click();
      await result("Checked out");
      await p.getByText("No members inside").waitFor();
      await input.fill("RD-1");
      await click("Check out");
      await result("Already outside");
      await input.fill("RD-1");
      await click("Check in");
      await result("Checked in");
      await input.fill("RD-1");
      await p.locator(".scan .depart").click();
      await result("Checked out");
      await input.fill("RD-1");
      await input.press("Enter");
      await result("Checked in");
      await p.getByLabel("Scanner action").selectOption("out");
      await input.fill("RD-1");
      await input.press("Enter");
      await result("Checked out");
      await p.locator("nav button").first().click();
      await p.locator(".recent .link").first().waitFor();
      await p.screenshot({ path: "overview.png" });
      await p.locator(".recent .link").first().click();
      await p.locator('.card img[src^="data:"]').waitFor();
      await app.evaluate(({ shell, BrowserWindow }) => {
        shell.openExternal = async (url) => {
          global.testChat = url;
        };
        BrowserWindow.getAllWindows()[0].webContents.startDrag = ({ file }) => {
          global.dragFile = file;
        };
      });
      await click("Open WhatsApp");
      await p.getByText(/Drag the QR into the WhatsApp chat/).waitFor();
      require("assert").equal(
        await app.evaluate(() => global.testChat),
        "https://wa.me/923001234567",
      );
      await click("Save QR PNG");
      await p.getByText(/QR saved/).waitFor();
      const png = fs.readFileSync(path.join(dir, "RD-1.png"));
      require("assert").equal(png.readUInt32BE(16), 640);
      await p.locator(".dragqr").dispatchEvent("dragstart");
      await new Promise((r) => setTimeout(r, 1000));
      const dragFile = await app.evaluate(() => global.dragFile);
      require("assert").deepStrictEqual(fs.readFileSync(dragFile), png);
      await p.keyboard.press("Escape");
      await p.locator("nav button").nth(5).click();
      await click("WhatsApp reminder");
      await p.getByText(/Review the WhatsApp message/).waitFor();
      const url = new URL(await app.evaluate(() => global.testChat));
      require("assert").equal(url.pathname, "/923001234567");
      require("assert").match(
        url.searchParams.get("text"),
        /Smoke User.*PKR 100 baqi/,
      );
      for (let i = 1; i <= 7; i++) {
        await p.locator("nav button").nth(i).click();
        await p.locator("header h1").waitFor();
      }

      await click("Add expense");
      await fill("amount", "25");
      await click("Save");
      await p.getByText("PKR 25", { exact: true }).first().waitFor();
      await click("Undo");
      await click("Confirm undo");
      await p.getByText("No records found").waitFor();
      await p.locator(".bottom button").click();
      await click("Health check");
      await p.getByText(/Database OK/).waitFor();
      await p.locator("nav button").nth(6).click();
      await click("Excel");
      await p.getByText("Document sent").waitFor();
      if (
        !require("fflate").unzipSync(
          fs.readFileSync(path.join(dir, "REP DESK.xlsx")),
        )["xl/worksheets/sheet1.xml"]
      )
        throw Error("Excel");
      await app.close();
      app = await launch();
      p = await app.firstWindow();
      p.setDefaultTimeout(15000);
      await auth();
      await click("Sign in");
      await p.locator(".recent .link").first().waitFor();
      console.log(
        "PASS UI setup, pricing, registration, receipt, manual ID, duplicate QR, card, navigation, restart",
      );
    } catch (e) {
      console.error(await p.locator("body").innerText({ timeout: 2000 }));
      throw e;
    }
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
