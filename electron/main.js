const { app, BrowserWindow } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");

let mainWindow = null;
let nextProcess = null;

const PORT = 3000;

function getServerPath() {
  if (app.isPackaged) {
    return path.join(
      process.resourcesPath,
      "next",
      "standalone",
      "server.js"
    );
  }

  return path.join(
    app.getAppPath(),
    ".next",
    "standalone",
    "server.js"
  );
}

function getServerDirectory() {
  return path.dirname(getServerPath());
}

function waitForServer() {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const maxAttempts = 60;

    function check() {
      const request = http.get(
        `http://127.0.0.1:${PORT}`,
        (response) => {
          response.resume();

          if (response.statusCode >= 200 && response.statusCode < 500) {
            console.log("Next.js está respondiendo.");
            resolve();
          } else {
            retry();
          }
        }
      );

      request.on("error", retry);

      request.setTimeout(1000, () => {
        request.destroy();
        retry();
      });
    }

    function retry() {
      attempts++;

      console.log(
        `Esperando Next.js... ${attempts}/${maxAttempts}`
      );

      if (attempts >= maxAttempts) {
        reject(
          new Error(
            "Next.js no pudo iniciar después de 30 segundos."
          )
        );

        return;
      }

      setTimeout(check, 500);
    }

    check();
  });
}

function startNextServer() {
  return new Promise((resolve, reject) => {
    const serverPath = getServerPath();
    const serverDirectory = getServerDirectory();

    console.log("================================");
    console.log("PDF Tools");
    console.log("Servidor Next.js:");
    console.log(serverPath);
    console.log("Directorio:");
    console.log(serverDirectory);
    console.log("================================");

    nextProcess = spawn(
      process.execPath,
      [serverPath],
      {
        cwd: serverDirectory,

        env: {
          ...process.env,

          ELECTRON_RUN_AS_NODE: "1",

          PORT: PORT.toString(),

          HOSTNAME: "127.0.0.1",

          NODE_ENV: "production",

          NEXT_TELEMETRY_DISABLED: "1",
        },

        windowsHide: true,
      }
    );

    nextProcess.stdout.on("data", (data) => {
      console.log(`[Next.js] ${data}`);
    });

    nextProcess.stderr.on("data", (data) => {
      console.error(`[Next.js ERROR] ${data}`);
    });

    nextProcess.on("error", (error) => {
      console.error(
        "Error iniciando Next.js:",
        error
      );

      reject(error);
    });

    nextProcess.on("exit", (code) => {
      console.log(
        `Next.js terminó. Código: ${code}`
      );
    });

    waitForServer()
      .then(resolve)
      .catch(reject);
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,

    minWidth: 900,
    minHeight: 650,

    backgroundColor: "#09090b",

    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  try {
    await startNextServer();

    console.log("Next.js iniciado correctamente.");

    await mainWindow.loadURL(
      `http://127.0.0.1:${PORT}`
    );

    console.log("PDF Tools cargado.");

  } catch (error) {
    console.error(error);

    await mainWindow.loadURL(
      `data:text/html;charset=utf-8,
      <html>
        <body style="
          background:#09090b;
          color:white;
          font-family:Arial;
          padding:40px
        ">
          <h1>Error iniciando PDF Tools</h1>
          <pre>${String(error)}</pre>
        </body>
      </html>`
    );
  }
}

app.whenReady().then(async () => {
  await createWindow();

  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (nextProcess) {
    console.log("Cerrando Next.js...");

    nextProcess.kill();
    nextProcess = null;
  }

  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (nextProcess) {
    nextProcess.kill();
    nextProcess = null;
  }
});