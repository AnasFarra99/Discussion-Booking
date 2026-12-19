// بيانات تدريبية. يستخدم المحاضر المعرّف نفسه في جميع مساقاته.
const work = {
  start: "08:00",
  end: "15:00",
  breakStart: "11:00",
  breakEnd: "12:00",
  minutes: 20,
};
const courses = [
  { code: "MIS 231", name: "برمجة صفحات الويب", teachers: ["ahmad", "sara"] },
  { code: "MIS 232", name: "قواعد البيانات", teachers: ["sara", "mazen"] },
  { code: "MIS 331", name: "تحليل وتصميم النظم", teachers: ["mazen", "ahmad"] },
];
const teachers = {
  ahmad: { name: "د. أحمد علي", days: ["2027-01-10", "2027-01-11"] },
  sara: { name: "د. سارة محمود", days: ["2027-01-11", "2027-01-13"] },
  mazen: { name: "د. مازن حسن", days: ["2027-01-12", "2027-01-14"] },
};
