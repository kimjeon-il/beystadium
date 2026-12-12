import { BeystadiumDataStore, versionAssetUrl } from "#app/data-store";

const lazyInteractionSelector = [
  "button",
  "a[href]",
  "input",
  "summary",
  "[role='button']",
  "[data-category-catalog-open]",
  "[data-category-release-open]",
  "[data-category-anime-open]",
  "[data-category-anime-episodes-open]"
].join(",");
const categoryInteractionSelector = [
  "[data-category-catalog-open]",
  "[data-category-release-open]",
  "[data-category-anime-open]",
  "[data-category-anime-episodes-open]",
  "[data-category-manga-volumes-open]",
  "[data-category-manga-characters-open]",
  "[data-category-manga-serials-open]"
].join(",");

let appPromise = null;
let appLoaded = false;
const startupListeners = new window.AbortController();

const loadApp = () => {
  if (!appPromise) {
    appPromise = import("#app/entry").then(module => {
      appLoaded = true;
      startupListeners.abort();
      return module;
    });
  }
  return appPromise;
};

const appInteractionTarget = target => target?.closest?.(lazyInteractionSelector) || null;
const categoryInteractionTarget = target => target?.closest?.(categoryInteractionSelector) || null;

const primeApp = event => {
  if (appLoaded) return;
  const target = appInteractionTarget(event.target);
  if (target) void loadApp().then(module => module.prepareInteraction?.(target));
};
const primeCategoryApp = event => {
  if (appLoaded) return;
  const target = categoryInteractionTarget(event.target);
  if (target) void loadApp().then(module => module.prepareInteraction?.(target));
};

const replayClickAfterLoad = event => {
  if (appLoaded) return;
  const target = appInteractionTarget(event.target);
  if (!target) return;
  if (target.matches("a[href]") && (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  void loadApp().then(async module => {
    await module.prepareInteraction?.(target);
    target.click();
  });
};

const replayInputAfterLoad = event => {
  if (appLoaded || !event.target?.matches?.("input[type='search']")) return;
  const input = event.target;
  const value = input.value;
  event.stopImmediatePropagation();
  void loadApp().then(async module => {
    await module.prepareInteraction?.(input);
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};

const element = (tag, text = "", className = "") => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
};
const homeLink = ({ id }) => {
  const link = element("a");
  link.href = `#${id}`;
  link.dataset.homeReleaseId = id;
  return link;
};
function releaseTile(release, index) {
  const entry = element("li");
  const link = homeLink(release);
  link.className = "issue-product";
  const { no, kind, image, name } = release;
  const text = element("div");
  const category = element("span", "", "issue-kind");
  if (no) category.append(element("b", no));
  if (!index && kind) category.append(kind);
  const [, title, spec] = name.match(/^(.+?)\s+([0-9A-Z]+-\d{2}[A-Za-z0-9]+)$/) || ["", name];
  const heading = element("h3", title);
  if (spec) heading.append(" ", element("em", spec));
  text.append(category, heading);
  if (!index) text.append(element("span", "제품 상세", "issue-more"));
  link.append(text);
  if (image) {
    const photo = element("img");
    photo.alt = "";
    photo.src = versionAssetUrl(image);
    photo.addEventListener("error", () => photo.remove(), { once: true });
    link.append(photo);
  }
  entry.append(link);
  return entry;
}

function renderHomeReleases() {
  const { homeNews, homeReleases, homeArchive } = BeystadiumDataStore.home();
  const news = document.querySelector(".home-news");
  for (const item of homeNews) {
    const link = homeLink(item);
    const time = element("time", item.date.replaceAll("-", "."));
    time.dateTime = item.date;
    link.append(element("strong", item.label), element("span", item.name), time);
    news.append(link);
  }
  if (!homeReleases.length) return;
  const section = document.querySelector(".overview-recent");
  section.hidden = false;
  const list = section.querySelector(".overview-release-list");
  const buttons = section.querySelectorAll("[data-month-step]");
  const month = section.querySelector(".month-nav span");
  const pages = [homeReleases];
  let current = 0;
  function show(index) {
    const rows = pages[index];
    if (!rows) return;
    current = index;
    const [year, number] = rows[0].date.split("-");
    month.textContent = `${year}년 ${Number(number)}월`;
    list.replaceChildren(...rows.map(releaseTile));
    buttons[0].disabled = !homeArchive || (pages.length > 1 && index === pages.length - 1);
    buttons[1].disabled = !index;
  }
  buttons.forEach(button => button.addEventListener("click", async () => {
    if (pages.length === 1 && homeArchive) {
      button.disabled = true;
      try {
        const response = await fetch(homeArchive);
        if (!response.ok) throw Error(response.status);
        pages.push(...await response.json());
      } catch {
        button.disabled = false;
        month.textContent = "다시 시도해주세요";
        return;
      }
    }
    show(current + Number(button.dataset.monthStep));
  }));
  show(0);
}

try {
  await BeystadiumDataStore.initialize();
  renderHomeReleases();
  if (window.location.hash) {
    await loadApp();
  } else {
    document.documentElement.classList.remove("route-booting");
    const { signal } = startupListeners;
    document.addEventListener("pointerover", primeCategoryApp, { capture: true, passive: true, signal });
    document.addEventListener("pointerdown", primeApp, { capture: true, passive: true, signal });
    document.addEventListener("focusin", primeApp, { capture: true, signal });
    document.addEventListener("click", replayClickAfterLoad, { capture: true, signal });
    document.addEventListener("input", replayInputAfterLoad, { capture: true, signal });
    window.addEventListener("hashchange", () => void loadApp(), { signal });
  }
} catch (error) {
  document.documentElement.classList.remove("route-booting");
  console.error(error);
}
