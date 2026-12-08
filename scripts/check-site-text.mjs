// siteText.json 검사 스크립트. 관리자가 GitHub에서 문구를 고친 뒤 실수가 있으면
// 빌드 전에 "어디가 문제인지"를 한국어로 알려주고 빌드를 멈춥니다. (이 경우 기존 사이트는 그대로 유지됨)
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "src/content/siteText.json");
const errors = [];
const err = (path, msg) => errors.push(`  - ${path}: ${msg}`);

let raw;
try {
  raw = readFileSync(file, "utf8");
} catch {
  console.error("[문구 검사 실패] src/content/siteText.json 파일을 찾을 수 없습니다. 파일이 삭제되었는지 확인해주세요.");
  process.exit(1);
}

let data;
try {
  data = JSON.parse(raw);
} catch (e) {
  const m = /position (\d+)/.exec(String(e.message));
  let where = "";
  if (m) {
    const before = raw.slice(0, Number(m[1]));
    const line = before.split("\n").length;
    where = ` (약 ${line}번째 줄 근처)`;
  }
  console.error(
    `[문구 검사 실패] siteText.json 문법 오류${where}.\n` +
      "  흔한 원인: 따옴표(\") 누락·추가, 줄 끝 쉼표(,) 누락, 마지막 항목 뒤에 쉼표가 남음, 문구 안의 따옴표(\\\"로 써야 함), 문구 안의 줄바꿈(\\n으로 써야 함).\n" +
      `  상세: ${e.message}\n` +
      "  해결: GitHub의 파일 History에서 이전 버전을 확인해 되돌리거나 개발자에게 알려주세요."
  );
  process.exit(1);
}

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const str = (v, p, { allowEmpty = true } = {}) => {
  if (typeof v !== "string") err(p, "글자(따옴표로 감싼 값)여야 합니다. 항목이 지워졌거나 숫자/다른 형식이 들어갔는지 확인하세요.");
  else if (!allowEmpty && !v.trim()) err(p, "비워둘 수 없는 항목입니다.");
};
const num = (v, p) => {
  if (typeof v !== "number" || Number.isNaN(v)) err(p, "숫자여야 합니다. 숫자에는 따옴표를 붙이지 않습니다.");
};
const arr = (v, p, min = 0) => {
  if (!Array.isArray(v)) { err(p, "목록([ ... ])이어야 합니다."); return []; }
  if (v.length < min) err(p, `최소 ${min}개가 필요합니다. (목록을 비우거나 카드를 통째로 지우려면 개발자에게 요청하세요)`);
  return v;
};
const imageOk = (v, p) => {
  if (typeof v === "string" && v.startsWith("/") && !existsSync(join(root, "public", v))) {
    err(p, `이미지 파일을 찾을 수 없습니다: public${v}`);
  }
};

if (!isObj(data.home)) err("home", "항목이 없습니다.");
else for (const k of ["eyebrow", "title", "subtitle"]) str(data.home[k], `home.${k}`);

if (!isObj(data.footer)) err("footer", "항목이 없습니다.");
else arr(data.footer.familySites, "footer.familySites").forEach((s, i) => {
  str(s?.name, `footer.familySites[${i}].name`, { allowEmpty: false });
  str(s?.url, `footer.familySites[${i}].url`);
  if (typeof s?.url === "string" && s.url && !/^https?:\/\//.test(s.url)) err(`footer.familySites[${i}].url`, "http:// 또는 https:// 로 시작해야 합니다.");
});

const about = data.about;
if (!isObj(about)) err("about", "항목이 없습니다.");
else {
  arr(about.categories, "about.categories", 1).forEach((c, i) => {
    const p = `about.categories[${i}]`;
    ["key", "label", "summary", "color", "bg", "icon"].forEach((k) => str(c?.[k], `${p}.${k}`));
    arr(c?.details, `${p}.details`, 1).forEach((d, j) => {
      const q = `${p}.details[${j}]`;
      str(d?.title, `${q}.title`, { allowEmpty: false });
      str(d?.description, `${q}.description`);
      if (d?.role !== undefined) str(d.role, `${q}.role`);
      if (d?.image !== undefined) { str(d.image, `${q}.image`); imageOk(d.image, `${q}.image`); }
    });
  });
  arr(about.programs, "about.programs", 1).forEach((c, i) => {
    const p = `about.programs[${i}]`;
    ["name", "image", "period", "subtitle", "description"].forEach((k) => str(c?.[k], `${p}.${k}`, { allowEmpty: k === "subtitle" || k === "description" || k === "period" }));
    imageOk(c?.image, `${p}.image`);
    if (typeof c?.hasProjects !== "boolean") err(`${p}.hasProjects`, "true 또는 false(따옴표 없음)여야 합니다.");
    if (c?.filter !== undefined) str(c.filter, `${p}.filter`);
    if (c?.storyUrl !== undefined) {
      str(c.storyUrl, `${p}.storyUrl`);
      if (typeof c.storyUrl === "string" && c.storyUrl && !/^https?:\/\//.test(c.storyUrl)) err(`${p}.storyUrl`, "http:// 또는 https:// 로 시작해야 합니다. (링크가 없으면 \"\"로 비워두세요)");
    }
  });
  [["bigStats", ["label", "unit", "note", "icon", "bg", "border"]], ["smallStats", ["unit", "label", "icon"]]].forEach(([name, keys]) => {
    arr(about[name], `about.${name}`, 1).forEach((c, i) => {
      keys.forEach((k) => str(c?.[k], `about.${name}[${i}].${k}`));
      num(c?.value, `about.${name}[${i}].value`);
      imageOk(c?.icon, `about.${name}[${i}].icon`);
    });
  });
  ["childGrowth", "mentorGrowth"].forEach((name) =>
    arr(about[name], `about.${name}`, 1).forEach((c, i) => {
      ["icon", "label", "bg"].forEach((k) => str(c?.[k], `about.${name}[${i}].${k}`));
      num(c?.value, `about.${name}[${i}].value`);
      imageOk(c?.icon, `about.${name}[${i}].icon`);
    })
  );
  ["childReviews", "mentorReviews"].forEach((name) =>
    arr(about[name], `about.${name}`).forEach((c, i) => {
      str(c?.text, `about.${name}[${i}].text`);
      str(c?.author, `about.${name}[${i}].author`);
    })
  );
}

if (errors.length) {
  console.error(
    `[문구 검사 실패] siteText.json에서 ${errors.length}개 문제를 찾았습니다. 아래 항목을 확인해주세요.\n${errors.join("\n")}\n` +
      "  해결: 해당 부분을 고치거나, GitHub의 파일 History에서 이전 버전으로 되돌려주세요. (검사를 통과하기 전까지 사이트에는 반영되지 않고 기존 사이트가 유지됩니다)"
  );
  process.exit(1);
}
console.log("[문구 검사] siteText.json 이상 없음");
