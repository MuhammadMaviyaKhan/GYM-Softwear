const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path"),
  fs = require("fs");
const { pathToFileURL } = require("url");
const index = path.join(__dirname, "dist", "index.html");
if (!app.requestSingleInstanceLock()) app.quit();
else
  app
    .whenReady()
    .then(async () => {
      const service = await require("./db.cjs").open(
        (!app.isPackaged && process.env.DESK_TEST) || app.getPath("userData"),
      );
      const win = new BrowserWindow({
        width: 1366,
        height: 810,
        minWidth: 1050,
        minHeight: 680,
        icon: path.join(__dirname, "icon.ico"),
        autoHideMenuBar: true,
        webPreferences: {
          preload: path.join(__dirname, "preload.cjs"),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
        },
      });
      const wc = win.webContents;
      wc.setWindowOpenHandler(() => ({ action: "deny" }));
      wc.on("will-navigate", (e) => e.preventDefault());
      wc.session.setPermissionRequestHandler((_w, _p, cb) => cb(false));
      setInterval(() => {
        try {
          service.daily();
        } catch (e) {
          dialog.showErrorBox("Daily backup failed", e.message);
        }
      }, 3600000);
      let dragDir;
      app.on("will-quit", () => {
        if (dragDir) {
          try {
            for (const name of fs.readdirSync(dragDir))
              if (/^RD-[0-9]+[.]png$/.test(name))
                fs.unlinkSync(path.join(dragDir, name));
            fs.rmdirSync(dragDir);
          } catch {}
        }
      });
      let queue = Promise.resolve();
      async function handle(a, p) {
        if (a === "state" || a === "reminder") {
          const data = await service.run("state");
          if (!data.user) {
            if (a === "state") return data;
            throw Error("Sign in first");
          }
          const chat = require("./whatsapp.cjs");
          const reminders = chat.reminders(data);
          if (a === "state") return { ...data, reminders };
          const reminder = reminders.find((r) => r.memberId === p.memberId);
          const member = data.members.find((m) => m.id === p.memberId);
          if (
            !reminder ||
            reminder.message !== p.message ||
            member.phone !== p.phone
          )
            throw Error("Details changed. Review the current balance first.");
          await require("electron").shell.openExternal(
            chat(member.phone) +
              "?text=" +
              encodeURIComponent(reminder.message),
          );
          return true;
        }
        if (["whatsapp", "dragQR", "saveQR"].includes(a)) {
          const { user, members } = await service.run("state");
          const member = user && members.find((m) => m.id === p.memberId);
          if (!member) throw Error("Sign in and select a member");
          if (a === "whatsapp") {
            await require("electron").shell.openExternal(
              require("./whatsapp.cjs")(member.phone),
            );
            return true;
          }
          if (
            typeof p.png !== "string" ||
            p.png.length > 150000 ||
            !p.png.startsWith("data:image/png;base64,")
          )
            throw Error("Invalid QR image");
          const { nativeImage } = require("electron");
          const image = nativeImage.createFromDataURL(p.png);
          if (image.isEmpty()) throw Error("Could not copy QR");
          const name = "RD-" + member.id + ".png";
          if (a === "saveQR") {
            const { filePath } = await dialog.showSaveDialog(win, {
              defaultPath: name,
              filters: [{ name: "QR image", extensions: ["png"] }],
            });
            if (!filePath) return false;
            fs.writeFileSync(filePath, image.toPNG());
          } else {
            dragDir ??= fs.mkdtempSync(
              path.join(app.getPath("temp"), "repdesk-qr-"),
            );
            const file = path.join(dragDir, name);
            fs.writeFileSync(file, image.toPNG());
            wc.startDrag({ file, icon: image.resize({ width: 64 }) });
          }
          return true;
        }
        if (["pdf", "xlsx", "print"].includes(a)) {
          const { user } = await service.run("state");
          if (!user) throw Error("Sign in first");
          if (a === "print")
            return new Promise((resolve, reject) =>
              wc.print(
                { printBackground: true, margins: { marginType: "none" } },
                (ok, error) => (ok ? resolve(true) : reject(Error(error))),
              ),
            );
          const { filePath } = await dialog.showSaveDialog(win, {
            defaultPath: "REP DESK." + a,
            filters: [{ name: a, extensions: [a] }],
          });
          if (!filePath) return false;
          if (a === "pdf")
            fs.writeFileSync(
              filePath,
              await wc.printToPDF({
                printBackground: true,
                preferCSSPageSize: true,
              }),
            );
          else {
            if (
              !Array.isArray(p.rows) ||
              !p.rows.every(
                (r) =>
                  Array.isArray(r) &&
                  r.every(
                    (x) => typeof x === "string" || typeof x === "number",
                  ),
              )
            )
              throw Error("Invalid table");
            fs.writeFileSync(filePath, require("./xlsx.cjs")(p.rows));
          }
          return true;
        }
        const res = await service.run(a, p);
        if (a === "backup") {
          const dest = dialog.showSaveDialogSync(win, {
            defaultPath: "REP-" + Date.now() + ".db",
          });
          if (!dest) return false;
          service.backup(dest);
          return true;
        }
        if (a === "restore") {
          const src = dialog.showOpenDialogSync(win, {
            filters: [{ name: "REP DESK", extensions: ["db"] }],
          });
          if (!src) return false;
          await service.restore(src[0]);
          return true;
        }
        return res;
      }
      ipcMain.handle("desk", (e, a, p) => {
        if (
          e.senderFrame !== wc.mainFrame ||
          e.senderFrame.url !== pathToFileURL(index).href
        )
          throw Error("Invalid sender");
        queue = queue
          .then(() => handle(a, p))
          .catch((e) => ({
            error:
              e.code === "P2002"
                ? "Name already in use"
                : e.code
                  ? "Operation failed. Check input and file access."
                  : e.message,
          }));
        return queue;
      });
      await win.loadFile(index);
    })
    .catch((e) => {
      dialog.showErrorBox("REP DESK startup failed", e.message);
      app.quit();
    });
app.on("window-all-closed", () => app.quit());
