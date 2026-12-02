export type StudentPrefix = "เด็กชาย" | "เด็กหญิง" | "นาย" | "นางสาว";

export interface StudentProfile {
  id: string;
  number: number;
  prefix: StudentPrefix;
  firstName: string;
  lastName: string;
  fullName: string;
  classId: string;
  className: string;
  shortClass: string;
  isCustomRegistered?: boolean;
}

export interface ClassRoom {
  id: string;
  name: string;
  shortName: string;
  levelGroup: "ประถมศึกษา" | "มัธยมศึกษา";
  students: StudentProfile[];
}

const M1_RAW_LIST: Array<{
  prefix: StudentPrefix;
  firstName: string;
  lastName: string;
}> = [
  { prefix: "เด็กชาย", firstName: "กัณณวัชรน์", lastName: "ฤทธิ์แผ่ว" },
  { prefix: "เด็กชาย", firstName: "จีรศักดิ์", lastName: "มูลวัน" },
  { prefix: "เด็กชาย", firstName: "ภัทรพล", lastName: "พันธ์จรุง" },
  { prefix: "เด็กชาย", firstName: "วายุ", lastName: "ภูน้ำเสียง" },
  { prefix: "เด็กชาย", firstName: "ทักษกร", lastName: "รักการ" },
  { prefix: "เด็กชาย", firstName: "แจคพอต", lastName: "มีอุดร" },
  { prefix: "เด็กชาย", firstName: "ธนกร", lastName: "แน่นอุดร" },
  { prefix: "เด็กชาย", firstName: "ศตวรรษศ์", lastName: "ศรีอุไล" },
  { prefix: "เด็กชาย", firstName: "ศักดินนท์", lastName: "มุดนาเวท" },
  { prefix: "เด็กชาย", firstName: "วุฒิชัย", lastName: "การมลเรือง" },
  { prefix: "เด็กหญิง", firstName: "ปิญชาน์", lastName: "จุฬาฤทธิ์" },
  { prefix: "เด็กหญิง", firstName: "ศิรดา", lastName: "สังสุวรรณ" },
  { prefix: "เด็กหญิง", firstName: "มณิฐชญาณ์", lastName: "คำหงษา" },
];

export const CLASSROOMS: ClassRoom[] = [
  {
    id: "m1",
    name: "ชั้นมัธยมศึกษาปีที่ 1",
    shortName: "ม.1",
    levelGroup: "มัธยมศึกษา",
    students: M1_RAW_LIST.map((item, idx) => ({
      id: `m1-${idx + 1}`,
      number: idx + 1,
      prefix: item.prefix,
      firstName: item.firstName,
      lastName: item.lastName,
      fullName: `${item.prefix} ${item.firstName} ${item.lastName}`,
      classId: "m1",
      className: "ชั้นมัธยมศึกษาปีที่ 1",
      shortClass: "ม.1",
    })),
  },
  {
    id: "m2",
    name: "ชั้นมัธยมศึกษาปีที่ 2",
    shortName: "ม.2",
    levelGroup: "มัธยมศึกษา",
    students: [],
  },
  {
    id: "m3",
    name: "ชั้นมัธยมศึกษาปีที่ 3",
    shortName: "ม.3",
    levelGroup: "มัธยมศึกษา",
    students: [],
  },
  {
    id: "p4",
    name: "ชั้นประถมศึกษาปีที่ 4",
    shortName: "ป.4",
    levelGroup: "ประถมศึกษา",
    students: [],
  },
  {
    id: "p5",
    name: "ชั้นประถมศึกษาปีที่ 5",
    shortName: "ป.5",
    levelGroup: "ประถมศึกษา",
    students: [],
  },
  {
    id: "p6",
    name: "ชั้นประถมศึกษาปีที่ 6",
    shortName: "ป.6",
    levelGroup: "ประถมศึกษา",
    students: [],
  },
];

export const ALL_STUDENTS: StudentProfile[] = CLASSROOMS.flatMap(
  (c) => c.students
);

export function findStudentById(id: string): StudentProfile | null {
  return ALL_STUDENTS.find((s) => s.id === id) ?? null;
}
