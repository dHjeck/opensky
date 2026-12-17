const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { statSync, realpathSync } = require("node:fs");
const { win32: path } = require("node:path");

const office = (exe) => [
  "Microsoft Office/root/Office16/" + exe,
  "Microsoft Office/Office16/" + exe,
];
const apps = {
  chrome: {
    label: "Google Chrome",
    paths: ["Google/Chrome/Application/chrome.exe"],
    user: "Google/Chrome/Application/chrome.exe",
  },
  edge: {
    label: "Microsoft Edge",
    paths: ["Microsoft/Edge/Application/msedge.exe"],
  },
  word: { label: "Word", paths: office("WINWORD.EXE") },
  excel: { label: "Excel", paths: office("EXCEL.EXE") },
  vscode: {
    label: "VS Code",
    paths: ["Microsoft VS Code/Code.exe"],
    user: "Programs/Microsoft VS Code/Code.exe",
  },
  whatsapp: {
    label: "WhatsApp",
    id: "5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App",
  },
  teams: { label: "Teams", id: "MSTeams_8wekyb3d8bbwe!MSTeams" },
};
const windowsApps = Object.freeze(Object.keys(apps));

function isFile(file) {
  try {
    // Do not follow an install directory or executable redirected elsewhere.
    return (
      statSync(file).isFile() &&
      realpathSync.native(file).toLowerCase() === file.toLowerCase()
    );
  } catch {
    return false;
  }
}

const hives = { HKCU: 0x80000001, HKLM: 0x80000002 };
let regGetValue;
function registryPath(hive, exe, view) {
  regGetValue ??= require("koffi")
    .load("advapi32.dll")
    .func(
      "int32_t __stdcall RegGetValueW(intptr_t, const char16_t *, const char16_t *, uint32_t, void *, void *, _Inout_ uint32_t *)",
    );
  // Only the default string value. Windows expands REG_EXPAND_SZ for us.
  const flags = (view === 64 ? 0x10000 : 0x20000) | 0x02 | 0x04;
  const buffer = Buffer.alloc(32768 * 2);
  const size = [buffer.length];
  const result = regGetValue(
    hives[hive] | 0, // Predefined HKEYs are sign-extended LONGs.
    "Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\" + exe,
    null,
    flags,
    null,
    buffer,
    size,
  );
  if (result === 0 && size[0] >= 2)
    return buffer.toString("utf16le", 0, size[0] - 2);
}

function registeredFile(exe, read, exists) {
  if (!read) return;
  for (const hive of ["HKCU", "HKLM"]) {
    for (const view of [64, 32]) {
      let file;
      try {
        file = read(hive, exe, view);
      } catch {
        continue;
      }
      if (typeof file !== "string") continue;
      if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1);
      // App Paths must name a single local executable, never a command line.
      if (
        /^[a-z]:\\/i.test(file) &&
        !/[\x00-\x1f<>:"/|?*]/.test(file.slice(2)) &&
        !/[. ]\\/.test(file) &&
        path.normalize(file) === file &&
        path.basename(file).toLowerCase() === exe.toLowerCase() &&
        exists(file)
      )
        return file;
    }
  }
}

let getPackages;
function registered(family) {
  // A size query checks registration for this user without listing their apps.
  getPackages ??= require("koffi")
    .load("kernel32.dll")
    .func(
      "int GetPackagesByPackageFamily(const char16_t *, void *, void *, void *, void *)",
    );
  const count = Buffer.alloc(4);
  const result = getPackages(family, count, null, Buffer.alloc(4), null);
  return result === 122 && count.readUInt32LE() > 0; // ERROR_INSUFFICIENT_BUFFER
}

// No PATH search. Only allowlisted executables or an exact packaged app ID.
async function openWindowsApp(
  name,
  {
    env = process.env,
    // An injected environment must not use the host's registry.
    readAppPath = env === process.env ? registryPath : undefined,
    exists = isFile,
    installed = registered,
    run = spawn,
  } = {},
) {
  if (!windowsApps.includes(name)) throw Error("Unsupported app");
  const app = apps[name];
  const candidates = [];
  const add = (root, relative) => {
    if (/^[a-z]:[\\/]/i.test(root) && !root.split(/[\\/]/).includes(".."))
      candidates.push(path.join(root, relative));
  };
  const args = [];
  let file;
  if (app.id) {
    try {
      if (installed(app.id.split("!")[0])) add(env.SystemRoot, "explorer.exe");
    } catch {
      throw Error("Could not check whether " + app.label + " is installed.");
    }
    args.push("shell:AppsFolder\\" + app.id);
  } else {
    file = registeredFile(path.basename(app.paths[0]), readAppPath, exists);
    for (const root of new Set([
      env.ProgramFiles,
      env.ProgramW6432,
      env["ProgramFiles(x86)"],
    ]))
      for (const relative of app.paths) add(root, relative);
    if (app.user) add(env.LOCALAPPDATA, app.user);
  }
  file ??= candidates.find(exists);
  if (!file)
    throw Error(
      app.label + " was not found in a standard Windows installation.",
    );
  try {
    const child = run(file, args, {
      detached: true,
      stdio: "ignore",
      shell: false,
    });
    await once(child, "spawn");
    child.unref();
  } catch {
    // A spawn error can contain the user's full installation path.
    throw Error("Could not open " + app.label + ".");
  }
}

module.exports = { windowsApps, openWindowsApp };
