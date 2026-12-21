import { createContext, useContext, useEffect, useState } from "react";
import more, { calendar } from "./locales_more";

// en/hi/ta live here; te/kn/ml/bn/mr are in locales_more.js. Missing keys fall back to English.
export const LANGUAGES = { en: "English", hi: "हिन्दी", ta: "தமிழ்", te: "తెలుగు", kn: "ಕನ್ನಡ", ml: "മലയാളം", bn: "বাংলা", mr: "मराठी" };

const dict = {
  en: {
    appName: "Study Platform", tagline: "Plan. Track. Improve.",
    dashboard: "Dashboard", subjects: "Subjects", timetable: "Timetable", tasks: "Tasks", exams: "Exams", logout: "Log out",
    email: "Email", password: "Password", fullName: "Full name", educationLevel: "Education level",
    school: "School", college: "College", competitive: "Competitive exam",
    login: "Log in", register: "Create account", haveAccount: "Already have an account?", noAccount: "New here?",
    add: "Add", delete: "Delete", loading: "Loading…",
    pending: "Pending", in_progress: "In progress", completed: "Completed",
    overall: "Overall progress", sessionsDone: "Sessions completed", tasksDone: "Tasks completed", bySubject: "Progress by subject",
    minutes: "min", nothingYet: "Nothing here yet.", upcomingExams: "Upcoming exams", daysLeft: "days left",
    subjectName: "Subject name", newSubject: "New subject", topics: "Topics", topicName: "New topic",
    date: "Date", startTime: "Start time", duration: "Duration (min)", subject: "Subject", topic: "Topic (optional)",
    notes: "Notes", addSession: "Add study session", noSessions: "No study sessions planned yet. Add your first one above.",
    taskTitle: "Task", dueDate: "Due date", addTask: "Add task",
    examName: "Exam name", examDate: "Exam date", revisionPlan: "Revision plan", addExam: "Add exam", addSubjectFirst: "Add a subject first.",
  },
  hi: {
    appName: "स्टडी प्लेटफ़ॉर्म", tagline: "योजना बनाएँ। ट्रैक करें। सुधारें।",
    dashboard: "डैशबोर्ड", subjects: "विषय", timetable: "समय-सारणी", tasks: "कार्य", exams: "परीक्षाएँ", logout: "लॉग आउट",
    email: "ईमेल", password: "पासवर्ड", fullName: "पूरा नाम", educationLevel: "शिक्षा स्तर",
    school: "स्कूल", college: "कॉलेज", competitive: "प्रतियोगी परीक्षा",
    login: "लॉग इन", register: "खाता बनाएँ", haveAccount: "पहले से खाता है?", noAccount: "नए हैं?",
    add: "जोड़ें", delete: "हटाएँ", loading: "लोड हो रहा है…",
    pending: "लंबित", in_progress: "जारी", completed: "पूर्ण",
    overall: "कुल प्रगति", sessionsDone: "पूर्ण सत्र", tasksDone: "पूर्ण कार्य", bySubject: "विषयवार प्रगति",
    minutes: "मिनट", nothingYet: "अभी कुछ नहीं है।", upcomingExams: "आगामी परीक्षाएँ", daysLeft: "दिन शेष",
    subjectName: "विषय का नाम", newSubject: "नया विषय", topics: "टॉपिक", topicName: "नया टॉपिक",
    date: "तारीख़", startTime: "शुरू होने का समय", duration: "अवधि (मिनट)", subject: "विषय", topic: "टॉपिक (वैकल्पिक)",
    notes: "नोट्स", addSession: "अध्ययन सत्र जोड़ें", noSessions: "अभी कोई अध्ययन सत्र नहीं है। ऊपर अपना पहला सत्र जोड़ें।",
    taskTitle: "कार्य", dueDate: "अंतिम तिथि", addTask: "कार्य जोड़ें",
    examName: "परीक्षा का नाम", examDate: "परीक्षा की तारीख़", revisionPlan: "पुनरावृत्ति योजना", addExam: "परीक्षा जोड़ें", addSubjectFirst: "पहले एक विषय जोड़ें।",
  },
  ta: {
    appName: "ஸ்டடி பிளாட்ஃபார்ம்", tagline: "திட்டமிடுங்கள். கண்காணியுங்கள். மேம்படுங்கள்.",
    dashboard: "டாஷ்போர்டு", subjects: "பாடங்கள்", timetable: "நேர அட்டவணை", tasks: "பணிகள்", exams: "தேர்வுகள்", logout: "வெளியேறு",
    email: "மின்னஞ்சல்", password: "கடவுச்சொல்", fullName: "முழு பெயர்", educationLevel: "கல்வி நிலை",
    school: "பள்ளி", college: "கல்லூரி", competitive: "போட்டித் தேர்வு",
    login: "உள்நுழை", register: "கணக்கை உருவாக்கு", haveAccount: "ஏற்கனவே கணக்கு உள்ளதா?", noAccount: "புதியவரா?",
    add: "சேர்", delete: "நீக்கு", loading: "ஏற்றுகிறது…",
    pending: "நிலுவையில்", in_progress: "நடைபெறுகிறது", completed: "முடிந்தது",
    overall: "மொத்த முன்னேற்றம்", sessionsDone: "முடிந்த அமர்வுகள்", tasksDone: "முடிந்த பணிகள்", bySubject: "பாடவாரி முன்னேற்றம்",
    minutes: "நிமி", nothingYet: "இன்னும் எதுவும் இல்லை.", upcomingExams: "வரவிருக்கும் தேர்வுகள்", daysLeft: "நாட்கள் உள்ளன",
    subjectName: "பாடத்தின் பெயர்", newSubject: "புதிய பாடம்", topics: "தலைப்புகள்", topicName: "புதிய தலைப்பு",
    date: "தேதி", startTime: "தொடக்க நேரம்", duration: "கால அளவு (நிமி)", subject: "பாடம்", topic: "தலைப்பு (விருப்பம்)",
    notes: "குறிப்புகள்", addSession: "படிப்பு அமர்வைச் சேர்", noSessions: "இன்னும் படிப்பு அமர்வுகள் இல்லை. மேலே முதல் அமர்வைச் சேர்க்கவும்.",
    taskTitle: "பணி", dueDate: "கடைசி தேதி", addTask: "பணியைச் சேர்",
    examName: "தேர்வின் பெயர்", examDate: "தேர்வு தேதி", revisionPlan: "திருப்புதல் திட்டம்", addExam: "தேர்வைச் சேர்", addSubjectFirst: "முதலில் ஒரு பாடத்தைச் சேர்க்கவும்.",
  },
};

Object.assign(dict, more);
for (const l of Object.keys(calendar)) Object.assign(dict[l], calendar[l]);

const I18n = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem("sp_lang") || "en");
  useEffect(() => {
    localStorage.setItem("sp_lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);
  const t = (k) => dict[lang]?.[k] ?? dict.en[k] ?? k;
  return <I18n.Provider value={{ lang, setLang, t }}>{children}</I18n.Provider>;
}

export const useI18n = () => useContext(I18n);
