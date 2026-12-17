import type {Data} from "./model";
const subjects:Record<string,RegExp>={
 "วิชาการ":/วิชาการ|คณิต|วิทยา|ฟิสิกส์|ชีว|เคมี|คอมพิวเตอร์|โอลิมปิก|สอวน|ภาษา|วิจัย|research|science|math|engineering/i,
 "คอมพิวเตอร์":/คอมพิวเตอร์|ซอฟต์แวร์|โค้ด|โปรแกรม|ดิจิทัล|หุ่นยนต์|เทคโนโลยีสารสนเทศ|ปัญญาประดิษฐ์|คอมฯ|computer|coding|programming|robot|hackathon|software|digital|\bAI\b/i,
 "คณิตศาสตร์":/คณิต|สถิติ|math|statistics/i,
 "วิทยาศาสตร์":/วิทยาศาสตร์|วิทย์|ฟิสิกส์|เคมี|ชีววิทยา|ดาราศาสตร์|ทดลอง|science|biology|physics|chemistry|astronomy/i,
 "วิศวกรรม":/วิศว|engineer|สิ่งประดิษฐ์|นวัตกรรม/i,
 "สุขภาพ":/แพทย์|พยาบาล|เภสัช|ทันต|สุขภาพ|medical|health/i,
 "ภาษาและงานเขียน":/ภาษา|เขียน|วรรณ|เรียงความ|สุนทรพจน์|บทกวี|english/i,
 "ศิลปะและสื่อ":/ศิลป|ดนตรี|ภาพถ่าย|วาด|คลิป|ออกแบบ|ภาพยนตร์|วิดีโอ|logo|design/i,
 "จิตอาสา":/จิตอาสา|อาสาสมัคร|สิ่งแวดล้อม|อนุรักษ์/
};
export const interests=Object.keys(subjects);
export function hasTopic(row:Data,topic:string){
 return !topic||!!subjects[topic]?.test([row.title,row.tag,row.topics,row.body].join(" "))
}