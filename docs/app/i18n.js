// Zestseva — English & Telugu interface text
const I18N = {
 te: {
  "Dashboard": "డాష్‌బోర్డ్", "Panchangam": "పంచాంగం", "Calendar": "క్యాలెండర్", "Muhurthams": "ముహూర్తాలు", "Events": "కార్యక్రమాలు", "My invitations": "నా ఆహ్వానాలు", "Bookings": "బుకింగ్‌లు", "Customers": "భక్తులు / కస్టమర్లు",
  "Upcoming tithis": "రాబోయే తిథులు", "Expenses": "ఖర్చులు", "Reports": "నివేదికలు", "TV display": "టీవీ ప్రదర్శన", "Slots": "సమయ స్లాట్లు", "Members & approvals": "సభ్యులు & ఆమోదాలు", "Space settings": "స్థల సెట్టింగ్‌లు",
  "My spaces": "నా స్థలాలు", "Users & roles": "వాడుకరులు & పాత్రలు", "Notifications": "నోటిఫికేషన్లు", "Profile": "ప్రొఫైల్", "Sign out": "సైన్ అవుట్", "Sign in": "సైన్ ఇన్", "Create account": "ఖాతా సృష్టించండి",
  "Mobile number": "మొబైల్ నంబర్", "Password": "పాస్‌వర్డ్", "Full name": "పూర్తి పేరు", "Forgot password?": "పాస్‌వర్డ్ మర్చిపోయారా?", "Recovery code": "రికవరీ కోడ్", "New password": "కొత్త పాస్‌వర్డ్", "Reset password": "పాస్‌వర్డ్ రీసెట్",
  "Today": "ఈరోజు", "Tithi": "తిథి", "Nakshatra": "నక్షత్రం", "Yoga": "యోగం", "Karana": "కరణం", "Weekday": "వారం", "Lunar month": "మాసం", "Paksha": "పక్షం", "Sunrise": "సూర్యోదయం", "Sunset": "సూర్యాస్తమయం",
  "Rahu kalam": "రాహు కాలం", "Yamagandam": "యమగండం", "Gulika": "గుళిక కాలం", "Abhijit muhurtham": "అభిజిత్ ముహూర్తం", "Samvatsaram": "సంవత్సరం", "Ayana": "ఆయనం", "Ritu": "ఋతువు", "Sun sign": "సూర్య రాశి", "Moon sign": "చంద్ర రాశి", "Festivals": "పండుగలు",
  "Shukla": "శుక్ల", "Krishna": "కృష్ణ", "until": "వరకు", "then": "తర్వాత", "Marriage": "వివాహం", "Griha pravesham": "గృహప్రవేశం", "Good day": "శుభ దినం",
  "New event": "కొత్త కార్యక్రమం", "Title": "పేరు", "Type": "రకం", "Date": "తేదీ", "Start": "ప్రారంభం", "End": "ముగింపు", "Venue": "వేదిక", "Address": "చిరునామా", "Conductor": "నిర్వాహకులు (పురోహితులు)", "Host": "యజమాని",
  "People needed": "కావలసిన వారు", "Amount per person": "ఒక్కొక్కరికి దక్షిణ", "Total fee": "మొత్తం రుసుము", "Notes": "గమనికలు", "Status": "స్థితి", "Save": "సేవ్", "Cancel": "రద్దు", "Delete": "తొలగించు", "Edit": "మార్చు", "Add": "జోడించు",
  "Invite people": "ఆహ్వానించండి", "Accept": "అంగీకరించు", "Decline": "తిరస్కరించు", "Accepted": "అంగీకరించారు", "Declined": "తిరస్కరించారు", "Invited": "ఆహ్వానించబడ్డారు", "Bhokta": "భోక్త", "Purohit": "పురోహితులు", "Assistant": "సహాయకులు",
  "Language": "భాష", "Search": "వెతకండి", "Name": "పేరు", "Phone": "ఫోన్", "Gotra": "గోత్రం", "Departed souls": "పితృదేవతలు", "Relation": "సంబంధం", "Date of passing": "మరణించిన తేదీ", "Next shraddha": "తదుపరి శ్రాద్ధం",
  "Approve": "ఆమోదించు", "Reject": "తిరస్కరించు", "Pending": "పెండింగ్", "Approved": "ఆమోదించబడింది", "Role": "పాత్ర", "Join": "చేరండి", "Create space": "స్థలం సృష్టించండి", "Calendar system": "క్యాలెండర్ విధానం", "Location": "ప్రదేశం",
  "No data yet.": "ఇంకా సమాచారం లేదు.", "Amount": "మొత్తం", "Paid": "చెల్లించారు", "Category": "వర్గం", "Income": "ఆదాయం", "Balance": "నిల్వ", "Upcoming": "రాబోయేవి", "Past": "గతం", "Welcome": "స్వాగతం",
 }
};
let LANG = localStorage.zsLang || "en";
const t = k => (LANG === "te" && I18N.te[k]) || k;
