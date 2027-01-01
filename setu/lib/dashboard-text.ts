export const words = {
  hinglish: { parent: "Parent", teacher: "Teacher", centre_admin: "Centre Admin", super_admin: "Super Admin",
    mine: "Aapke bachche", batches: "Aapke batches", students: "Students", centres: "Tuition centres",
    empty: "Abhi yahan kuch nahi hai.", attendance: "Attendance lagayein", manage: "Batch aur student jodein",
    fees: "Fees dekhein", tests: "Tests aur results", homework: "Homework aur timetable", messages: "Messages",
    notifications: "Notifications", present: "Is mahine present", none: "Attendance nahi lagi", error: "Data load nahi hua" },
  hi: { parent: "अभिभावक", teacher: "शिक्षक", centre_admin: "सेंटर एडमिन", super_admin: "सुपर एडमिन",
    mine: "आपके बच्चे", batches: "आपके बैच", students: "विद्यार्थी", centres: "ट्यूशन सेंटर",
    empty: "अभी यहाँ कुछ नहीं है।", attendance: "हाज़िरी लगाएँ", manage: "बैच और विद्यार्थी जोड़ें",
    fees: "फीस देखें", tests: "टेस्ट और रिज़ल्ट", homework: "होमवर्क और समय-सारणी", messages: "संदेश",
    notifications: "सूचनाएँ", present: "इस महीने उपस्थित", none: "हाज़िरी नहीं लगी", error: "डेटा लोड नहीं हुआ" },
  en: { parent: "Parent", teacher: "Teacher", centre_admin: "Centre Admin", super_admin: "Super Admin",
    mine: "Your children", batches: "Your batches", students: "Students", centres: "Tuition centres",
    empty: "Nothing here yet.", attendance: "Mark attendance", manage: "Add batches and students",
    fees: "View fees", tests: "Tests and results", homework: "Homework and timetable", messages: "Messages",
    notifications: "Notifications", present: "Present this month", none: "No attendance yet", error: "Could not load data" },
};
export type Lang = keyof typeof words;
