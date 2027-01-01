export const text = {
  hinglish: { tag: "Shiksha aur parivaar ke beech ek setu.", phone: "Mobile number", password: "Password (kam se kam 8)", login: "Login karein", signup: "Account banayein", bad: "10 digit ka number aur 8+ akshar ka password daalein.", fail: "Nahi ho paya: " },
  hi: { tag: "शिक्षा और परिवार के बीच एक सेतु।", phone: "मोबाइल नंबर", password: "पासवर्ड (कम से कम 8)", login: "लॉगिन करें", signup: "खाता बनाएँ", bad: "10 अंकों का नंबर और 8+ अक्षरों का पासवर्ड डालें।", fail: "नहीं हो पाया: " },
  en: { tag: "A bridge between education and family.", phone: "Mobile number", password: "Password (at least 8)", login: "Log in", signup: "Create account", bad: "Enter a 10-digit number and a password of 8+ characters.", fail: "That did not work: " },
};
export type Lang = keyof typeof text;
