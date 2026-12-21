-- Guests receive only the selected homepage fields via the Worker.
revoke select on public.content, public.years from anon;

-- Update only known passages. Keep the school's other copy and new edits.
update public.content
set data = jsonb_set(
  jsonb_set(data, '{privacy}', to_jsonb(
    replace(replace(replace(data->>'privacy',
      'อ่านข่าว คำนวณเกรด อ่านชีท และทำแบบทดสอบได้โดยไม่ต้องสมัครบัญชี',
      'เข้าสู่ระบบเพื่อใช้บริการนักเรียน'),
      'โหมดไม่ระบุตัวตนไม่บันทึกรหัสบัญชีในเรื่อง',
      'เรื่องใหม่ผูกกับบัญชีผู้ส่งเพื่อดูประวัติและติดตามผล'),
      'ผู้ถือรหัสติดตามเห็นสถานะและคำตอบ จึงควรเก็บไว้เป็นความลับ',
      'ดูสถานะและคำตอบได้ในเรื่องของฉัน ควรออกจากระบบเมื่อใช้เครื่องร่วมกัน')
  )),
  '{guide}', to_jsonb(replace(data->>'guide',
    'เลือกเสนอแนะ ระบุประเภทและรายละเอียด เลือกไม่ระบุตัวตนหากต้องการ บันทึกรหัสที่ได้ไว้ทันที ใช้รหัสในช่องติดตามเรื่องเพื่อดูสถานะและคำตอบ',
    'เลือกแจ้งเรื่องใหม่ ใส่หัวข้อและรายละเอียด เมื่อส่งแล้วให้เปิดเรื่องของฉันเพื่อดูสถานะและคำตอบ'))
)
where id='site' and kind='site' and data->>'privacy' is not null and data->>'guide' is not null
  and (data->>'privacy' like '%ผู้ถือรหัสติดตาม%' or data->>'guide' like '%ใช้รหัสในช่องติดตามเรื่อง%');
