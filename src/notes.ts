// Indexed by the original trip ID, independent of the editable map order.
const ids = [
  "AVIJBiPfWOo",
  "AoMsezQae5e",
  "1gXUCjAdxbB",
  "A5n4XPR3H73",
  "3ur0h2E1v7u",
  "ySMc6GxjLJ",
  "4MZQXYCunt9",
  "8RhrzsB9lGh",
  "2lEz6ff3SFV",
  "93BFA16L5g",
];
const titles = [
  "苏A牛马周末游之厦门（不请假版）",
  "苏A牛马周末游之西双版纳（不请假版）",
  "苏A牛马周末游之成都毕棚沟（不请假版）",
  "苏A牛马清明游之银川（不请假版）",
  "菲律宾旅游攻略｜行程篇（薄荷-oslob-墨宝）",
  "苏A牛马周末游之景德镇（超级摆烂不请假版）",
  "苏A牛马周末游之贵州安顺（不请假版）",
  "苏A牛马周末游之桂林阳朔（不请假版）",
  "26中秋国庆｜荷德奥三国游11天账单及红黑榜",
  "苏A牛马周末游之单休首尔看con",
];
export const notes = titles.map((title, i) => ({
  title,
  url: "https://xhslink.com/o/" + ids[i],
  noLeave: title.includes("不请假"),
}));
export const recorded = notes.filter((n) => n.noLeave).length;
