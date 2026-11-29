import type { LanguageCode } from './types';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
];

export type TranslationKeys = {
  appName: string;
  tagline: string;
  nav: {
    dashboard: string;
    billing: string;
    inventory: string;
    customers: string;
    udhaar: string;
    expenses: string;
    reports: string;
    aiAssistant: string;
    settings: string;
    home: string;
  };
  auth: {
    login: string;
    signup: string;
    logout: string;
    email: string;
    password: string;
    fullName: string;
    forgotPassword: string;
    createShop: string;
  };
  actions: {
    newBill: string;
    addProduct: string;
    addStock: string;
    askAi: string;
    completeSale: string;
    save: string;
    cancel: string;
    confirm: string;
    search: string;
  };
  dashboard: {
    todaysSales: string;
    ordersToday: string;
    totalExpenses: string;
    estimatedProfit: string;
    weeklySales: string;
    lowStockAlerts: string;
    recentTransactions: string;
  };
};

const en: TranslationKeys = {
  appName: 'Kirana AI',
  tagline: 'Your Smart Kirana Business Assistant',
  nav: {
    dashboard: 'Dashboard',
    billing: 'Billing / POS',
    inventory: 'Products & Inventory',
    customers: 'Customers',
    udhaar: 'Udhaar',
    expenses: 'Expenses',
    reports: 'Reports',
    aiAssistant: 'AI Assistant',
    settings: 'Settings',
    home: 'Home',
  },
  auth: {
    login: 'Login',
    signup: 'Create Account',
    logout: 'Logout',
    email: 'Email Address',
    password: 'Password',
    fullName: 'Full Name',
    forgotPassword: 'Forgot Password?',
    createShop: 'Create Shop Profile',
  },
  actions: {
    newBill: 'New Bill (POS)',
    addProduct: 'Add Product',
    addStock: 'Add Stock',
    askAi: 'Ask Kirana AI',
    completeSale: 'Complete Sale',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Approve & Confirm',
    search: 'Search',
  },
  dashboard: {
    todaysSales: "Today's Sales",
    ordersToday: 'Orders Today',
    totalExpenses: 'Total Expenses',
    estimatedProfit: 'Estimated Profit',
    weeklySales: 'Weekly Sales Overview',
    lowStockAlerts: 'Low-Stock Alerts',
    recentTransactions: 'Recent Transactions',
  },
};

const hi: TranslationKeys = {
  appName: 'किराना AI',
  tagline: 'आपका स्मार्ट किराना बिज़नेस असिस्टेंट',
  nav: {
    dashboard: 'डैशबोर्ड',
    billing: 'बिलिंग / POS',
    inventory: 'उत्पाद और स्टॉक',
    customers: 'ग्राहक',
    udhaar: 'उधार खाता',
    expenses: 'खर्च',
    reports: 'रिपोर्ट',
    aiAssistant: 'AI असिस्टेंट',
    settings: 'सेटिंग्स',
    home: 'होम',
  },
  auth: {
    login: 'लॉगिन',
    signup: 'नया खाता बनाएं',
    logout: 'लॉगआउट',
    email: 'ईमेल पता',
    password: 'पासवर्ड',
    fullName: 'पूरा नाम',
    forgotPassword: 'पासवर्ड भूल गए?',
    createShop: 'दुकान प्रोफ़ाइल बनाएं',
  },
  actions: {
    newBill: 'नया बिल (POS)',
    addProduct: 'उत्पाद जोड़ें',
    addStock: 'स्टॉक जोड़ें',
    askAi: 'किराना AI से पूछें',
    completeSale: 'बिल पूरा करें',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    confirm: 'मंज़ूर करें',
    search: 'खोजें',
  },
  dashboard: {
    todaysSales: 'आज की बिक्री',
    ordersToday: 'आज के ऑर्डर',
    totalExpenses: 'कुल खर्च',
    estimatedProfit: 'अनुमानित मुनाफा',
    weeklySales: 'साप्ताहिक बिक्री',
    lowStockAlerts: 'कम स्टॉक अलर्ट',
    recentTransactions: 'हाल के बिल',
  },
};

const gu: TranslationKeys = {
  appName: 'કિરાણા AI',
  tagline: 'તમારો સ્માર્ટ કિરાણા બિઝનેસ આસિસ્ટન્ટ',
  nav: {
    dashboard: 'ડેશબોર્ડ',
    billing: 'બિલિંગ / POS',
    inventory: 'પ્રોડક્ટ્સ અને સ્ટોક',
    customers: 'ગ્રાહકો',
    udhaar: 'ઉધાર ખાતું',
    expenses: 'ખર્ચ',
    reports: 'રિપોર્ટ્સ',
    aiAssistant: 'AI આસિસ્ટન્ટ',
    settings: 'સેટિંગ્સ',
    home: 'હોમ',
  },
  auth: {
    login: 'લૉગિન',
    signup: 'નવું ખાતું બનાવો',
    logout: 'લૉગઆઉટ',
    email: 'ઈમેલ સરનામું',
    password: 'પાસવર્ડ',
    fullName: 'પૂરું નામ',
    forgotPassword: 'પાસવર્ડ ભૂલી ગયા?',
    createShop: 'દુકાન પ્રોફાઇલ બનાવો',
  },
  actions: {
    newBill: 'નવું બિલ (POS)',
    addProduct: 'પ્રોડક્ટ ઉમેરો',
    addStock: 'સ્ટોક ઉમેરો',
    askAi: 'કિરાણા AI ને પૂછો',
    completeSale: 'બિલ પૂર્ણ કરો',
    save: 'સાચવો',
    cancel: 'રદ કરો',
    confirm: 'મંજૂર કરો',
    search: 'શોધો',
  },
  dashboard: {
    todaysSales: 'આજનું વેચાણ',
    ordersToday: 'આજના ઓર્ડર',
    totalExpenses: 'કુલ ખર્ચ',
    estimatedProfit: 'અંદાજિત નફો',
    weeklySales: 'સાપ્તાહિક વેચાણ',
    lowStockAlerts: 'ઓછો સ્ટોક એલર્ટ',
    recentTransactions: 'તાજેતરના બિલ',
  },
};

const mr: TranslationKeys = {
  appName: 'किराणा AI',
  tagline: 'तुमचा स्मार्ट किराणा बिझनेस असिस्टंट',
  nav: {
    dashboard: 'डॅशबोर्ड',
    billing: 'बिलिंग / POS',
    inventory: 'वस्तू आणि साठा',
    customers: 'ग्राहक',
    udhaar: 'उधार खाते',
    expenses: 'खर्च',
    reports: 'अहवाल',
    aiAssistant: 'AI असिस्टंट',
    settings: 'सेटिंग्ज',
    home: 'होम',
  },
  auth: {
    login: 'लॉगिन',
    signup: 'नवीन खाते तयार करा',
    logout: 'लॉगआउट',
    email: 'ईमेल पत्ता',
    password: 'पासवर्ड',
    fullName: 'पूर्ण नाव',
    forgotPassword: 'पासवर्ड विसरलात?',
    createShop: 'दुकान प्रोफाइल तयार करा',
  },
  actions: {
    newBill: 'नवीन बिल (POS)',
    addProduct: 'वस्तू जोडा',
    addStock: 'साठा जोडा',
    askAi: 'किराणा AI ला विचारा',
    completeSale: 'बिल पूर्ण करा',
    save: 'जतन करा',
    cancel: 'रद्द करा',
    confirm: 'मंजूर करा',
    search: 'शोधा',
  },
  dashboard: {
    todaysSales: 'आजची विक्री',
    ordersToday: 'आजच्या ऑर्डर्स',
    totalExpenses: 'एकूण खर्च',
    estimatedProfit: 'अंदाजे नफा',
    weeklySales: 'साप्ताहिक विक्री',
    lowStockAlerts: 'कमी साठा सूचना',
    recentTransactions: 'अलीकडील बिले',
  },
};

const bn: TranslationKeys = {
  appName: 'কিরানা AI',
  tagline: 'আপনার স্মার্ট কিরানা বিজনেস অ্যাসিস্ট্যান্ট',
  nav: {
    dashboard: 'ড্যাশবোর্ড',
    billing: 'বিলিং / POS',
    inventory: 'পণ্য ও স্টক',
    customers: 'গ্রাহক',
    udhaar: 'বাকি খাতা',
    expenses: 'খরচ',
    reports: 'রিপোর্ট',
    aiAssistant: 'AI অ্যাসিস্ট্যান্ট',
    settings: 'সেটিংস',
    home: 'হোম',
  },
  auth: {
    login: 'লগইন',
    signup: 'নতুন অ্যাকাউন্ট খুলুন',
    logout: 'লগআউট',
    email: 'ইমেল ঠিকানা',
    password: 'পাসওয়ার্ড',
    fullName: 'পুরো নাম',
    forgotPassword: 'পাসওয়ার্ড ভুলে গেছেন?',
    createShop: 'দোকানের প্রোফাইল তৈরি করুন',
  },
  actions: {
    newBill: 'নতুন বিল (POS)',
    addProduct: 'পণ্য যোগ করুন',
    addStock: 'স্টক যোগ করুন',
    askAi: 'কিরানা AI-কে জিজ্ঞাসা করুন',
    completeSale: 'বিল সম্পন্ন করুন',
    save: 'সংরক্ষণ করুন',
    cancel: 'বাতিল করুন',
    confirm: 'অনুমোদন করুন',
    search: 'খুঁজুন',
  },
  dashboard: {
    todaysSales: 'আজকের বিক্রি',
    ordersToday: 'আজকের অর্ডার',
    totalExpenses: 'মোট খরচ',
    estimatedProfit: 'আনুমানিক লাভ',
    weeklySales: 'সাপ্তাহিক বিক্রি',
    lowStockAlerts: 'কম স্টক সতর্কতা',
    recentTransactions: 'সাম্প্রতিক বিল',
  },
};

const ta: TranslationKeys = {
  appName: 'கிரானா AI',
  tagline: 'உங்கள் ஸ்மார்ட் கடை உதவியாளர்',
  nav: {
    dashboard: 'முகப்பு பலகை',
    billing: 'பில்லிங் / POS',
    inventory: 'பொருட்கள் & இருப்பு',
    customers: 'வாடிக்கையாளர்கள்',
    udhaar: 'கடன் கணக்கு',
    expenses: 'செலவுகள்',
    reports: 'அறிக்கைகள்',
    aiAssistant: 'AI உதவியாளர்',
    settings: 'அமைப்புகள்',
    home: 'முகப்பு',
  },
  auth: {
    login: 'உள்நுழைவு',
    signup: 'கணக்கை உருவாக்கவும்',
    logout: 'வெளியேறு',
    email: 'மின்னஞ்சல்',
    password: 'கடவுச்சொல்',
    fullName: 'முழு பெயர்',
    forgotPassword: 'கடவுச்சொல் மறந்ததா?',
    createShop: 'கடை சுயவிவரத்தை உருவாக்கவும்',
  },
  actions: {
    newBill: 'புதிய பில் (POS)',
    addProduct: 'பொருள் சேர்',
    addStock: 'இருப்பு சேர்',
    askAi: 'கிரானா AI-யிடம் கேளுங்கள்',
    completeSale: 'விற்பனையை முடிக்கவும்',
    save: 'சேமி',
    cancel: 'ரத்து செய்',
    confirm: 'உறுதி செய்',
    search: 'தேடு',
  },
  dashboard: {
    todaysSales: 'இன்றைய விற்பனை',
    ordersToday: 'இன்றைய ஆர்டர்கள்',
    totalExpenses: 'மொத்த செலவு',
    estimatedProfit: 'மதிப்பிடப்பட்ட லாபம்',
    weeklySales: 'வாராந்திர விற்பனை',
    lowStockAlerts: 'குறைந்த இருப்பு எச்சரிக்கை',
    recentTransactions: 'சமீபத்திய பில்கள்',
  },
};

const te: TranslationKeys = {
  appName: 'కిరాణా AI',
  tagline: 'మీ స్మార్ట్ కిరాణా బిజినెస్ అసిస్టెంట్',
  nav: {
    dashboard: 'డాష్‌బోర్డ్',
    billing: 'బిల్లింగ్ / POS',
    inventory: 'ఉత్పత్తులు & స్టాక్',
    customers: 'కస్టమర్లు',
    udhaar: 'ఉధార్ ఖాతా',
    expenses: 'ఖర్చులు',
    reports: 'నివేదికలు',
    aiAssistant: 'AI అసిస్టెంట్',
    settings: 'సెట్టింగ్స్',
    home: 'హోమ్',
  },
  auth: {
    login: 'లాగిన్',
    signup: 'ఖాతాను సృష్టించండి',
    logout: 'లాగౌట్',
    email: 'ఇమెయిల్ చిరునామా',
    password: 'పాస్‌వర్డ్',
    fullName: 'పూర్తి పేరు',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    createShop: 'దుకాణం ప్రొఫైల్ సృష్టించండి',
  },
  actions: {
    newBill: 'కొత్త బిల్లు (POS)',
    addProduct: 'ఉత్పత్తిని జోడించండి',
    addStock: 'స్టాక్ జోడించండి',
    askAi: 'కిరాణా AI ని అడగండి',
    completeSale: 'బిల్లు పూర్తి చేయండి',
    save: 'సేవ్ చేయండి',
    cancel: 'రద్దు చేయండి',
    confirm: 'ఆమోదించండి',
    search: 'వెతకండి',
  },
  dashboard: {
    todaysSales: 'నేటి అమ్మకాలు',
    ordersToday: 'నేటి ఆర్డర్లు',
    totalExpenses: 'మొత్తం ఖర్చులు',
    estimatedProfit: 'అంచనా లాభం',
    weeklySales: 'వారపు అమ్మకాలు',
    lowStockAlerts: 'తక్కువ స్టాక్ హెచ్చరికలు',
    recentTransactions: 'ఇటీవలి బిల్లులు',
  },
};

const kn: TranslationKeys = {
  appName: 'ಕಿರಾಣಾ AI',
  tagline: 'ನಿಮ್ಮ ಸ್ಮಾರ್ಟ್ ಕಿರಾಣಿ ವ್ಯಾಪಾರ ಸಹಾಯಕ',
  nav: {
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    billing: 'ಬಿಲ್ಲಿಂಗ್ / POS',
    inventory: 'ಉತ್ಪನ್ನಗಳು & ಸ್ಟಾಕ್',
    customers: 'ಗ್ರಾಹಕರು',
    udhaar: 'ಉಧಾರ್ ಖಾತೆ',
    expenses: 'ಖರ್ಚುಗಳು',
    reports: 'ವರದಿಗಳು',
    aiAssistant: 'AI ಸಹಾಯಕ',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    home: 'ಹೋಮ್',
  },
  auth: {
    login: 'ಲಾಗಿನ್',
    signup: 'ಖಾತೆ ರಚಿಸಿ',
    logout: 'ಲಾಗ್‌ಔಟ್',
    email: 'ಇಮೇಲ್ ವಿಳಾಸ',
    password: 'ಪಾಸ್‌ವರ್ಡ್',
    fullName: 'ಪೂರ್ಣ ಹೆಸರು',
    forgotPassword: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರುವಿರಾ?',
    createShop: 'ಅಂಗಡಿ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ',
  },
  actions: {
    newBill: 'ಹೊಸ ಬಿಲ್ (POS)',
    addProduct: 'ಉತ್ಪನ್ನ ಸೇರಿಸಿ',
    addStock: 'ಸ್ಟಾಕ್ ಸೇರಿಸಿ',
    askAi: 'ಕಿರಾಣಾ AI ಕೇಳಿ',
    completeSale: 'ಮಾರಾಟ ಪೂರ್ಣಗೊಳಿಸಿ',
    save: 'ಉಳಿಸಿ',
    cancel: 'ರದ್ದುಮಾಡಿ',
    confirm: 'ಅನುಮೋದಿಸಿ',
    search: 'ಹುಡುಕಿ',
  },
  dashboard: {
    todaysSales: 'ಇಂದಿನ ಮಾರಾಟ',
    ordersToday: 'ಇಂದಿನ ಆರ್ಡರ್‌ಗಳು',
    totalExpenses: 'ಒಟ್ಟು ಖರ್ಚು',
    estimatedProfit: 'ಅಂದಾಜು ಲಾಭ',
    weeklySales: 'ವಾರದ ಮಾರಾಟ',
    lowStockAlerts: 'ಕಡಿಮೆ ಸ್ಟಾಕ್ ಎಚ್ಚರಿಕೆ',
    recentTransactions: 'ಇತ್ತೀಚಿನ ಬಿಲ್‌ಗಳು',
  },
};

const ml: TranslationKeys = {
  appName: 'കിരാന AI',
  tagline: 'നിങ്ങളുടെ സ്മാർട്ട് കട സഹായി',
  nav: {
    dashboard: 'ഡാഷ്‌ബോർഡ്',
    billing: 'ബില്ലിംഗ് / POS',
    inventory: 'ഉൽപ്പന്നങ്ങൾ & സ്റ്റോക്ക്',
    customers: 'ഉപഭോക്താക്കൾ',
    udhaar: 'കടം കണക്ക്',
    expenses: 'ചെലവുകൾ',
    reports: 'റിപ്പോർട്ടുകൾ',
    aiAssistant: 'AI അസിസ്റ്റന്റ്',
    settings: 'ക്രമീകരണങ്ങൾ',
    home: 'ഹോം',
  },
  auth: {
    login: 'ലോഗിൻ',
    signup: 'അക്കൗണ്ട് തുടങ്ങുക',
    logout: 'ലോഗൗട്ട്',
    email: 'ഇമെയിൽ വിലാസം',
    password: 'പാസ്‌വേഡ്',
    fullName: 'മുഴുവൻ പേര്',
    forgotPassword: 'പാസ്‌വേഡ് മറന്നോ?',
    createShop: 'കട പ്രൊഫൈൽ ഉണ്ടാക്കുക',
  },
  actions: {
    newBill: 'പുതിയ ബിൽ (POS)',
    addProduct: 'ഉൽപ്പന്നം ചേർക്കുക',
    addStock: 'സ്റ്റോക്ക് ചേർക്കുക',
    askAi: 'കിരാന AI-യോട് ചോദിക്കുക',
    completeSale: 'വിൽപ്പന പൂർത്തിയാക്കുക',
    save: 'സേവ് ചെയ്യുക',
    cancel: 'റദ്ദാക്കുക',
    confirm: 'അംഗീകരിക്കുക',
    search: 'തിരയുക',
  },
  dashboard: {
    todaysSales: 'ഇന്നത്തെ വിൽപ്പന',
    ordersToday: 'ഇന്നത്തെ ഓർഡറുകൾ',
    totalExpenses: 'ആകെ ചെലവ്',
    estimatedProfit: 'കണക്കാക്കിയ ലാഭം',
    weeklySales: 'ആഴ്ചയിലെ വിൽപ്പന',
    lowStockAlerts: 'കുറഞ്ഞ സ്റ്റോക്ക് മുന്നറിയിപ്പ്',
    recentTransactions: 'സമീപകാല ബില്ലുകൾ',
  },
};

export const translations: Record<LanguageCode, TranslationKeys> = {
  en,
  hi,
  gu,
  mr,
  bn,
  ta,
  te,
  kn,
  ml,
};

export function getTranslations(lang: LanguageCode | undefined | null): TranslationKeys {
  if (!lang || !(lang in translations)) return translations.en;
  return translations[lang];
}
