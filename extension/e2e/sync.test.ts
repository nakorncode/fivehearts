// End-to-end cloud sync: the built extension in Chromium, talking to a fake Upstash server on 127.0.0.1 that
// holds the cloud copy. Nothing leaves the machine; the certificate in fixtures/ is test-only and holds no secret.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type BrowserContext, type Locator, type Page } from "playwright";
import { build } from "../build.ts";
import { FAKE_HOST, TEST_TOKEN, UPSTASH_KEY, startFakeUpstash, type FakeUpstash } from "./fake-upstash.ts";
import { FIXTURE, PLAYLIST_URL } from "./fixture-page.ts";

const SHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "screenshots");
// The page's own library key in localStorage.
const LIBRARY_KEY = "fivehearts.library.v1";
// The songs of the fixture page. Device A rates Sparkle; device B rates 前前前世 on its own.
const SPARKLE = "Sparkle";
const SPARKLE_ID = "aaaaaaaaaaa";
const OTHER = "前前前世";
const OTHER_ID = "bbbbbbbbbbb";
// The library a second device starts with, before its first sync: one rating of its own, no sync state.
const OWN_LIBRARY = JSON.stringify({ version: 1, categories: [], ratings: { [OTHER_ID]: { overall: 2 } } });

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-sync-e2e-"));
const extension = path.join(temp, "extension");
const contexts: BrowserContext[] = [];
const fakes: FakeUpstash[] = [];
let profiles = 0;

before(async () => {
  await build(extension);
});

after(async () => {
  for (const context of contexts) {
    await context.close();
  }
  for (const fake of fakes) {
    await fake.close();
  }
  fs.rmSync(temp, { recursive: true, force: true });
});

type Device = { context: BrowserContext; page: Page; id: string };
type Payload = { format: number; library: { ratings: Record<string, Record<string, number>> } };
type StoredLibrary = { ratings: Record<string, Record<string, number>> } | null;

async function newFake(): Promise<FakeUpstash> {
  const fake = await startFakeUpstash();
  fakes.push(fake);
  return fake;
}

const fakeUrl = (fake: FakeUpstash) => `https://${FAKE_HOST}:${fake.port}`;
const cloudField = (fake: FakeUpstash, field: string): string | null => fake.state.hashes.get(UPSTASH_KEY)?.get(field) ?? null;
const cloudVersion = (fake: FakeUpstash): number => Number(cloudField(fake, "v") ?? "0");
const cloudPayload = (fake: FakeUpstash): Payload => JSON.parse(cloudField(fake, "d") ?? "null") as Payload;

// Runs before each page script of the browser. It fills in the library only on YouTube Music, and only when nothing is saved yet.
function seedLibrary(text: string): void {
  if (location.origin === "https://music.youtube.com" && localStorage.getItem("fivehearts.library.v1") === null) {
    localStorage.setItem("fivehearts.library.v1", text);
  }
}

// Starts a browser with its own profile and the built extension. The fake's host resolves to the loopback address;
// every other host stays unresolved. Returns once the playlist page is up, with the extension's id.
async function launchDevice(fake: FakeUpstash, library?: string): Promise<Device> {
  profiles += 1;
  const context = await chromium.launchPersistentContext(path.join(temp, `profile-${profiles}`), {
    // The full Chromium; the headless shell cannot load extensions.
    channel: "chromium",
    viewport: { width: 1280, height: 720 },
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      // The fake's host goes to 127.0.0.1. The rule for it is listed first, then the wildcard that leaves every other host unresolved.
      `--host-resolver-rules=MAP ${FAKE_HOST} 127.0.0.1,MAP * ~NOTFOUND`,
      // The fake's certificate is self-signed and only for the fake; the host rule above sends nothing else to it.
      "--ignore-certificate-errors",
      "--no-proxy-server",
    ],
  });
  contexts.push(context);
  // The page is a stand-in for YouTube Music; the fake's host is let through to the fake, and anything else is refused.
  await context.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    if (url.href.startsWith("https://music.youtube.com/")) {
      return route.fulfill({ contentType: "text/html; charset=utf-8", body: FIXTURE });
    }
    return url.hostname === FAKE_HOST ? route.continue() : route.abort();
  });
  if (library !== undefined) {
    await context.addInitScript(seedLibrary, library);
  }
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(PLAYLIST_URL);
  await page.locator("#fivehearts-hearts").waitFor({ state: "attached" });
  // The extension's service worker is the one that holds its id in its url.
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  return { context, page, id: new URL(worker.url()).host };
}

const statusIs = (page: Page, text: string) =>
  page.waitForFunction((expected) => document.querySelector("[role=status]")?.textContent === expected, text);

async function openOptions(device: Device): Promise<Page> {
  const options = await device.context.newPage();
  await options.goto(`chrome-extension://${device.id}/options.html`);
  // The form is filled in once the saved settings are read, so that the first read cannot overwrite typed text.
  await options.waitForFunction(() => (document.querySelector("[role=status]")?.textContent ?? "") !== "");
  return options;
}

// Saves the sync settings on the options page, then closes it.
async function configure(device: Device, fake: FakeUpstash, deviceName: string): Promise<void> {
  const options = await openOptions(device);
  await options.locator("#cloud-url").fill(fakeUrl(fake));
  await options.locator("#cloud-token").fill(TEST_TOKEN);
  await options.locator("#cloud-device").fill(deviceName);
  await options.getByRole("button", { name: "Save", exact: true }).click();
  await statusIs(options, "saved");
  await options.close();
}

// Opens the playlist page again, so that the page runs its sync on open.
async function reopenPlaylist(page: Page): Promise<void> {
  await page.goto(PLAYLIST_URL);
  await page.locator("#fivehearts-hearts").waitFor({ state: "attached" });
}

// A device with its settings saved, whose playlist page has run its sync on open.
async function configuredDevice(fake: FakeUpstash, deviceName: string, library?: string): Promise<Device> {
  const device = await launchDevice(fake, library);
  await configure(device, fake, deviceName);
  await reopenPlaylist(device.page);
  return device;
}

const menuLogo = (page: Page) => page.getByRole("button", { name: "fivehearts menu" });
const syncLine = (page: Page) => page.locator(".fivehearts-sync-status");

// Opens the Settings view from the main list. The menu is opened only when it is closed.
async function openSettings(page: Page): Promise<void> {
  if ((await menuLogo(page).getAttribute("aria-expanded")) !== "true") {
    await menuLogo(page).click();
  }
  await page.locator("button.fivehearts-to-settings").click();
  await page.locator("button.fivehearts-sync-now").waitFor({ state: "attached" });
}

const heartButton = (page: Page, hearts: number, title: string) => page.getByRole("button", { name: `Rate ${hearts} of 5 hearts: ${title}` });

// A heart is an icon: a solid heart has its body filled, an outline heart has none.
const isSolid = (heart: Locator) => heart.evaluate((node) => node.querySelector("path")?.getAttribute("fill") === "currentColor");

async function storedLibrary(page: Page): Promise<StoredLibrary> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), LIBRARY_KEY);
}

// Device A's first push: rates Sparkle 4 hearts, then runs Sync now from the Settings view and waits for version 1.
async function pushSparkle(device: Device, fake: FakeUpstash): Promise<void> {
  await heartButton(device.page, 4, SPARKLE).click();
  await openSettings(device.page);
  await device.page.locator("button.fivehearts-sync-now").click();
  await fake.waitFor(() => cloudVersion(fake) === 1);
  await syncLine(device.page)
    .filter({ hasText: /^Synced \d\d:\d\d$/ })
    .waitFor();
}

test("the options page saves the settings, tests the connection, and does not show the token after a reload", async () => {
  const fake = await newFake();
  const device = await launchDevice(fake);
  const options = await openOptions(device);
  await options.locator("#cloud-url").fill(fakeUrl(fake));
  await options.locator("#cloud-token").fill(TEST_TOKEN);
  await options.locator("#cloud-device").fill("laptop-a");
  await options.getByRole("button", { name: "Save", exact: true }).click();
  await statusIs(options, "saved");
  await options.getByRole("button", { name: "Test connection", exact: true }).click();
  await statusIs(options, "connected, version 0");
  // The page sent one HGET, and the fake answered it.
  assert.deepEqual(fake.requests, ["HGET"]);

  await options.reload();
  await options.waitForFunction(() => document.querySelector("#cloud-token")?.getAttribute("placeholder") === "saved");
  assert.equal(await options.locator("#cloud-token").inputValue(), "");
  assert.equal(await options.locator("#cloud-url").inputValue(), fakeUrl(fake));
  assert.equal(await options.locator("#cloud-device").inputValue(), "laptop-a");
  const exposed = await options.evaluate(
    (token) =>
      [
        document.documentElement.outerHTML,
        document.body.innerText,
        ...Array.from(document.querySelectorAll("input"), (input) => input.value),
      ].some((text) => text.includes(token)),
    TEST_TOKEN,
  );
  assert.equal(exposed, false);
});

test("Sync now pushes this device's hearts as version 1, and the token never reaches the page", async () => {
  const fake = await newFake();
  const device = await configuredDevice(fake, "laptop-a");
  await pushSparkle(device, fake);

  assert.equal(cloudVersion(fake), 1);
  assert.equal(cloudField(fake, "by"), "laptop-a");
  const payload = cloudPayload(fake);
  assert.equal(payload.format, 1);
  assert.equal(payload.library.ratings[SPARKLE_ID]?.overall, 4);

  await device.page.locator(".fivehearts-menu").screenshot({ path: path.join(SHOTS, "sync-settings.png") });

  // The token is searched for in the page's markup and in both of its storages.
  const leaks = await device.page.evaluate(
    (token) => {
      const stored = (store: Storage) =>
        Object.keys(store)
          .map((key) => `${key}=${store.getItem(key)}`)
          .join("\n");
      return [document.documentElement.outerHTML, stored(localStorage), stored(sessionStorage)].filter((text) =>
        text.includes(token),
      ).length;
    },
    TEST_TOKEN,
  );
  assert.equal(leaks, 0);
});

test("a second device pulls the cloud copy when its page opens, with no click", async () => {
  const fake = await newFake();
  const laptop = await configuredDevice(fake, "laptop-a");
  await pushSparkle(laptop, fake);

  // The second device starts with nothing; its first sync on open takes the cloud copy.
  const phone = await configuredDevice(fake, "phone-b");
  await phone.page.waitForFunction(
    ([key, id]) => JSON.parse(localStorage.getItem(key) ?? "null")?.ratings?.[id]?.overall === 4,
    [LIBRARY_KEY, SPARKLE_ID],
  );
  await heartButton(phone.page, 4, SPARKLE).waitFor({ state: "attached" });
  assert.equal(await isSolid(heartButton(phone.page, 4, SPARKLE)), true);
  // A pull writes nothing to the cloud.
  assert.equal(cloudVersion(fake), 1);
});

test("when both changed, the conflict dialog waits for a choice, and Merge keeps both devices' hearts", async () => {
  const fake = await newFake();
  const laptop = await configuredDevice(fake, "laptop-a");
  await pushSparkle(laptop, fake);

  // The phone holds its own rating and no sync state, so its first sync on open meets the cloud copy.
  const phone = await launchDevice(fake, OWN_LIBRARY);
  await configure(phone, fake, "phone-b");
  await reopenPlaylist(phone.page);
  const dialog = phone.page.locator("#fivehearts-sync-dialog");
  await dialog.waitFor();
  const text = (await dialog.textContent()) ?? "";
  assert.match(text, /This device: 1 song(?!s)/);
  assert.match(text, /Cloud: 1 song(?!s)/);
  assert.match(text, /by laptop-a/);
  // Nothing is written before the choice.
  assert.equal(cloudVersion(fake), 1);
  assert.equal(cloudPayload(fake).library.ratings[OTHER_ID], undefined);
  await phone.page.screenshot({ path: path.join(SHOTS, "sync-conflict.png") });

  await phone.page.locator("#fivehearts-sync-dialog .fivehearts-merge").click();
  await dialog.waitFor({ state: "detached" });
  await fake.waitFor(() => cloudVersion(fake) === 2);
  assert.equal(cloudField(fake, "by"), "phone-b");
  const ratings = cloudPayload(fake).library.ratings;
  assert.equal(ratings[SPARKLE_ID]?.overall, 4);
  assert.equal(ratings[OTHER_ID]?.overall, 2);

  // Both songs show their hearts on the phone, and the phone's own library holds both.
  assert.equal((await storedLibrary(phone.page))?.ratings[SPARKLE_ID]?.overall, 4);
  assert.equal(await isSolid(heartButton(phone.page, 4, SPARKLE)), true);
  assert.equal(await isSolid(heartButton(phone.page, 2, OTHER)), true);
});

test("Decide later changes nothing on either side and leaves the sync paused", async () => {
  const fake = await newFake();
  const laptop = await configuredDevice(fake, "laptop-a");
  await pushSparkle(laptop, fake);
  const cloudBefore = cloudField(fake, "d");

  const phone = await launchDevice(fake, OWN_LIBRARY);
  await configure(phone, fake, "phone-b");
  await reopenPlaylist(phone.page);
  const dialog = phone.page.locator("#fivehearts-sync-dialog");
  await dialog.waitFor();
  await phone.page.locator("#fivehearts-sync-dialog .fivehearts-cancel").click();
  await dialog.waitFor({ state: "detached" });

  await openSettings(phone.page);
  await syncLine(phone.page).filter({ hasText: "Sync paused: choose Sync now to decide" }).waitFor();
  assert.equal(cloudVersion(fake), 1);
  assert.equal(cloudField(fake, "d"), cloudBefore);
  assert.deepEqual((await storedLibrary(phone.page))?.ratings, { [OTHER_ID]: { overall: 2 } });
  assert.deepEqual((await storedLibrary(laptop.page))?.ratings, { [SPARKLE_ID]: { overall: 4 } });
});

test("a change made just before the page closes reaches the database, and the next open shows no conflict", async () => {
  const fake = await newFake();
  const laptop = await configuredDevice(fake, "laptop-a");
  await heartButton(laptop.page, 4, SPARKLE).click();
  // No wait for the push delay: the page closes at once, so only the close path can send the change.
  await laptop.page.close({ runBeforeUnload: true });

  await fake.waitFor(() => cloudVersion(fake) === 1);
  assert.equal(cloudField(fake, "by"), "laptop-a");
  assert.equal(cloudPayload(fake).library.ratings[SPARKLE_ID]?.overall, 4);

  const next = await laptop.context.newPage();
  await next.goto(PLAYLIST_URL);
  await next.locator("#fivehearts-hearts").waitFor({ state: "attached" });
  await openSettings(next);
  await syncLine(next)
    .filter({ hasText: /^Synced \d\d:\d\d$/ })
    .waitFor();
  assert.equal(await next.locator("#fivehearts-sync-dialog").count(), 0);
  assert.equal(await isSolid(heartButton(next, 4, SPARKLE)), true);
  assert.equal(cloudVersion(fake), 1);
});

test("with no settings saved, the status reads Sync is off and nothing is sent", async () => {
  const fake = await newFake();
  const device = await launchDevice(fake);
  await openSettings(device.page);
  await syncLine(device.page).filter({ hasText: "Sync is off" }).waitFor();
  assert.deepEqual(fake.requests, []);
});
